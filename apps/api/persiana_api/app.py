"""FastAPI wiring: thin on purpose. Every rule lives in queries.py/content.py (tested without a web framework).
Contract-first: /openapi.json serves api/openapi.yaml itself, so the documented contract can never drift from what the code claims."""
import hashlib
import json
import logging
import time
from typing import Annotated, Any, Literal

import yaml
from fastapi import FastAPI, Path, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import __version__
from .accesslog import clean_access_format, client_ip, format_access_record, render_access_log
from .accesslog import request_id as new_request_id
from .pagination import paginate
from .queries import REPORT_MAX_BODY_BYTES, NotFound, QueryError, validate_report
from .ratelimit import RateLimiter
from .reports import ReportSink, build_sink
from .repository import Repository, build_repository
from .security import security_headers
from .settings import Settings

Locale = Literal["fa", "en"]
Category = Literal["cultural", "natural", "intangible", "tentative"]
Slug = Annotated[str, Path(pattern=r"^[a-z0-9-]+$")]
LocaleQ = Annotated[Locale, Query()]


def error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse({"code": code, "message": message}, status_code=status)


# One error taxonomy for every failure: {code, message}. Clients switch on the stable `code`; the HTTP
# status carries the class. This mapping is the single source of truth (mirrored in api/openapi.yaml),
# so a framework-raised status never leaks an ad-hoc code.
HTTP_ERROR_CODES = {
    400: "validation_error",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    413: "payload_too_large",
    415: "unsupported_media_type",
    422: "validation_error",
    429: "rate_limited",
    500: "internal_error",
    503: "not_ready",
}


def http_error_code(status: int) -> str:
    """Map an HTTP status to the documented error code (``http_error`` for anything unmapped)."""
    return HTTP_ERROR_CODES.get(status, "http_error")


def create_app(settings: Settings | None = None, repo: Repository | None = None, reports: ReportSink | None = None) -> FastAPI:
    cfg = settings or Settings()
    app = FastAPI(title="PERSIANA API", version=__version__, docs_url="/docs", redoc_url=None)
    app.state.settings = cfg
    app.state.repo = repo or build_repository(cfg)
    app.state.reports = reports or build_sink(cfg)
    app.state.rate_limiter = RateLimiter(max(0, cfg.rate_limit_per_minute))
    access_format = clean_access_format(cfg.access_log)
    access_log = logging.getLogger("persiana.access")
    if access_format != "off":
        access_log.setLevel(logging.INFO)
        # Uvicorn configures its own loggers, not the root: attach a plain stderr handler when nobody
        # else has, so access lines are visible out of the box. Deployments can replace it.
        if not access_log.handlers and not logging.getLogger().handlers:
            handler = logging.StreamHandler()
            handler.setFormatter(logging.Formatter("%(message)s"))
            access_log.addHandler(handler)
            access_log.propagate = False

    def db() -> Repository:
        return app.state.repo

    def reply(request: Request, data: Any, media_type: str = "application/json") -> Response:
        """JSON + ETag + short public cache. A matching If-None-Match gets an empty 304."""
        body = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        etag = '"' + hashlib.sha1(body).hexdigest() + '"'
        headers = {"ETag": etag, "Cache-Control": f"public, max-age={cfg.cache_seconds}", "X-Content-Type-Options": "nosniff"}
        if request.headers.get("if-none-match") == etag:
            return Response(status_code=304, headers=headers)
        return Response(body, media_type=media_type, headers=headers)

    # Middleware order is deliberate: the access log is outermost, then security headers, then CORS,
    # then the rate limiter. A 429 therefore still carries X-Request-ID, the security set and the
    # CORS headers a browser needs to read the error.
    @app.middleware("http")
    async def _rate_limit(request: Request, call_next):
        limiter: RateLimiter = app.state.rate_limiter
        path = request.url.path.rstrip("/") or "/"
        if request.method == "OPTIONS" or limiter.limit == 0 or path in ("/health", "/health/ready"):
            return await call_next(request)
        key = client_ip(
            request.headers.get("x-forwarded-for"),
            request.client.host if request.client else None,
            trust_proxy=cfg.trust_proxy,
        )
        decision = limiter.check(key)
        if not decision.allowed:
            return JSONResponse({"code": "rate_limited", "message": "too many requests"}, status_code=429, headers=decision.headers())
        response = await call_next(request)
        for name, value in decision.headers().items():
            response.headers.setdefault(name, value)
        return response

    if cfg.cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(cfg.cors_origins),
            allow_methods=["GET", "POST"],
            allow_headers=["If-None-Match"],
            expose_headers=["X-Request-ID", "RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset", "Retry-After"],
        )

    # ---- security headers on every response (ADR-0020) ------------------------------
    @app.middleware("http")
    async def _security_headers(request: Request, call_next):
        response = await call_next(request)
        for name, value in security_headers(request.url.path).items():
            response.headers.setdefault(name, value)
        return response

    # ---- one structured access line per request + X-Request-ID -----------------------
    @app.middleware("http")
    async def _access_log(request: Request, call_next):
        rid = new_request_id(request.headers.get("x-request-id"))
        request.state.request_id = rid
        client = client_ip(
            request.headers.get("x-forwarded-for"),
            request.client.host if request.client else None,
            trust_proxy=cfg.trust_proxy,
        )
        started = time.perf_counter()

        def record(status: int, response: Response | None = None) -> None:
            if access_format == "off":
                return
            raw_length = response.headers.get("content-length") if response is not None else None
            try:
                size = int(raw_length) if raw_length is not None else 0
            except ValueError:
                size = 0
            entry = format_access_record(
                request_id=rid,
                client=client,
                method=request.method,
                path=request.url.path,
                query=request.url.query,
                status=status,
                duration_ms=(time.perf_counter() - started) * 1000,
                bytes_sent=size,
                user_agent=request.headers.get("user-agent", ""),
            )
            access_log.info("%s", render_access_log(entry, access_format))

        try:
            response = await call_next(request)
        except Exception:
            record(500)
            raise
        response.headers.setdefault("X-Request-ID", rid)
        record(response.status_code, response)
        return response

    # ---- errors always have the contract's { code, message } shape ----------------
    @app.exception_handler(StarletteHTTPException)
    async def _http(_: Request, exc: StarletteHTTPException):
        resp = error(exc.status_code, http_error_code(exc.status_code), str(exc.detail))
        # Forward headers the framework set on the exception (notably `Allow` on 405, RFC 9110). The
        # custom { code, message } body must not drop them.
        for name, value in (exc.headers or {}).items():
            resp.headers.setdefault(name, value)
        return resp

    @app.exception_handler(RequestValidationError)
    async def _invalid(_: Request, exc: RequestValidationError):
        first = exc.errors()[0] if exc.errors() else {}
        where = ".".join(str(p) for p in first.get("loc", ()) if p != "query")
        return error(422, "validation_error", f"{where}: {first.get('msg', 'invalid')}".strip(": "))

    @app.exception_handler(QueryError)
    async def _query(_: Request, exc: QueryError):
        return error(422, "validation_error", str(exc))

    @app.exception_handler(NotFound)
    async def _missing(_: Request, exc: NotFound):
        return error(404, "not_found", f"unknown slug: {exc}")

    @app.exception_handler(Exception)
    async def _unhandled(_: Request, exc: Exception):
        # Last line of defence: never leak a stack trace, always the documented shape. The access log
        # already recorded the 500; log the cause for the operator.
        logging.getLogger("persiana.error").exception("unhandled error: %s", exc)
        return error(500, "internal_error", "internal server error")

    # ---- health -------------------------------------------------------------------
    @app.get("/health")
    def get_health(request: Request):
        return JSONResponse(db().health())

    @app.get("/health/ready")
    def get_ready(request: Request):
        r: Repository = app.state.repo
        if not r.ready:
            return error(503, "not_ready", "database not reachable" if r.kind == "postgres" else "content directory not found")
        return JSONResponse({"status": "ok", "version": __version__})

    # ---- monitoring ingest (validate + log; persist only when a sink is configured) -----------
    @app.post("/api/v1/vitals", status_code=202)
    async def post_vitals(request: Request):
        declared = request.headers.get("content-length")
        try:
            if declared is not None and int(declared) > REPORT_MAX_BODY_BYTES:
                return error(413, "payload_too_large", f"report exceeds {REPORT_MAX_BODY_BYTES} bytes")
        except ValueError:
            return error(400, "validation_error", "invalid Content-Length")
        body = await request.body()
        if len(body) > REPORT_MAX_BODY_BYTES:
            return error(413, "payload_too_large", f"report exceeds {REPORT_MAX_BODY_BYTES} bytes")
        try:
            payload = json.loads(body or b"")
        except (ValueError, UnicodeDecodeError):
            return error(400, "validation_error", "body must be JSON")
        normalized = validate_report(payload)  # QueryError -> 422 via the handler above
        logging.getLogger("persiana.monitoring").info("report %s", json.dumps(normalized, ensure_ascii=False, separators=(",", ":")))
        # Persist when a sink is configured (off by default). Telemetry must never break the beacon:
        # a storage failure is logged, and the report is still accepted.
        try:
            app.state.reports.record(normalized)
        except Exception as exc:  # noqa: BLE001 - any sink failure means "not stored now"
            logging.getLogger("persiana.monitoring").warning("report sink failed (%s: %s)", type(exc).__name__, exc)
        return JSONResponse({"accepted": True}, status_code=202)

    # ---- heritage -----------------------------------------------------------------
    @app.get("/api/v1/heritage")
    def list_heritage(request: Request, locale: LocaleQ = "fa", category: Category | None = None, province: str | None = None, period: str | None = None,
                      style: str | None = None, q: Annotated[str | None, Query(max_length=100)] = None, sort: Literal["name", "year", "relevance"] = "name",
                      page: Annotated[int, Query(ge=1)] = 1, page_size: Annotated[int, Query(ge=1, le=50)] = 12,
                      cursor: Annotated[str | None, Query(min_length=1, max_length=64)] = None):
        return reply(request, db().list_heritage(locale=locale, category=category, province=province, period=period, style=style, q=q, sort=sort, page=page, page_size=page_size, cursor=cursor))

    @app.get("/api/v1/heritage/{slug}")
    def get_heritage(request: Request, slug: Slug, locale: LocaleQ = "fa"):
        return reply(request, db().get_heritage(slug))

    @app.get("/api/v1/heritage/{slug}/components")
    def list_components(request: Request, slug: Slug, locale: LocaleQ = "fa"):
        return reply(request, db().components(slug))

    # ---- taxonomies ---------------------------------------------------------------
    @app.get("/api/v1/provinces")
    def list_provinces(request: Request, locale: LocaleQ = "fa"):
        return reply(request, db().provinces())

    @app.get("/api/v1/periods")
    def list_periods(request: Request, locale: LocaleQ = "fa"):
        return reply(request, db().periods())

    @app.get("/api/v1/styles")
    def list_styles(request: Request, locale: LocaleQ = "fa"):
        return reply(request, db().styles())

    @app.get("/api/v1/elements")
    def list_elements(request: Request, locale: LocaleQ = "fa"):
        return reply(request, db().elements())

    # ---- architecture and articles: no content yet (content/architecture and content/journal hold only templates) ----
    @app.get("/api/v1/architecture/{type}/{slug}")
    def get_architecture(request: Request, type: Literal["period", "element"], slug: Slug, locale: LocaleQ = "fa"):
        raise NotFound(f"{type}/{slug}")

    @app.get("/api/v1/articles")
    def list_articles(request: Request, locale: LocaleQ = "fa", page: Annotated[int, Query(ge=1)] = 1, page_size: Annotated[int, Query(ge=1, le=50)] = 12,
                      cursor: Annotated[str | None, Query(min_length=1, max_length=64)] = None):
        try:
            _, pagination = paginate([], page=page, page_size=page_size, cursor=cursor)
        except ValueError as exc:
            return error(422, "validation_error", str(exc))
        return reply(request, {"items": [], "pagination": pagination})

    @app.get("/api/v1/articles/{slug}")
    def get_article(request: Request, slug: Slug, locale: LocaleQ = "fa"):
        raise NotFound(slug)

    # ---- map and search -----------------------------------------------------------
    @app.get("/api/v1/map/sites")
    def get_map_sites(request: Request, locale: LocaleQ = "fa"):
        return reply(request, db().map_sites(locale), "application/geo+json")

    @app.get("/api/v1/map/nearby")
    def get_nearby(request: Request, lng: Annotated[float, Query(ge=-180, le=180)], lat: Annotated[float, Query(ge=-90, le=90)], locale: LocaleQ = "fa",
                   radius_km: Annotated[float, Query(ge=1, le=1000)] = 100, limit: Annotated[int, Query(ge=1, le=20)] = 5):
        return reply(request, db().nearby(lng, lat, radius_km, limit, locale))

    @app.get("/api/v1/search")
    def search(request: Request, q: Annotated[str, Query(min_length=1, max_length=100)], locale: LocaleQ = "fa", limit: Annotated[int, Query(ge=1, le=50)] = 10):
        return reply(request, db().search(q, locale, limit))

    # ---- the served OpenAPI document is the contract file itself ---------------------
    def contract() -> dict[str, Any]:
        if app.openapi_schema is None:
            app.openapi_schema = yaml.safe_load(cfg.openapi_path.read_text(encoding="utf-8"))
        return app.openapi_schema

    app.openapi = contract  # type: ignore[method-assign]
    return app


app = create_app()
