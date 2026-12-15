"""FastAPI wiring: thin on purpose. Every rule lives in queries.py/content.py (tested without a web framework).
Contract-first: /openapi.json serves api/openapi.yaml itself, so the documented contract can never drift from what the code claims."""
import hashlib
import json
import logging
from typing import Annotated, Any, Literal

import yaml
from fastapi import FastAPI, Path, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import __version__
from .queries import REPORT_MAX_BODY_BYTES, NotFound, QueryError, validate_report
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


def create_app(settings: Settings | None = None, repo: Repository | None = None, reports: ReportSink | None = None) -> FastAPI:
    cfg = settings or Settings()
    app = FastAPI(title="PERSIANA API", version=__version__, docs_url="/docs", redoc_url=None)
    app.state.settings = cfg
    app.state.repo = repo or build_repository(cfg)
    app.state.reports = reports or build_sink(cfg)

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

    if cfg.cors_origins:
        app.add_middleware(CORSMiddleware, allow_origins=list(cfg.cors_origins), allow_methods=["GET", "POST"], allow_headers=["If-None-Match"])

    # ---- security headers on every response (ADR-0020) ------------------------------
    @app.middleware("http")
    async def _security_headers(request: Request, call_next):
        response = await call_next(request)
        for name, value in security_headers(request.url.path).items():
            response.headers.setdefault(name, value)
        return response

    # ---- errors always have the contract's { code, message } shape ----------------
    @app.exception_handler(StarletteHTTPException)
    async def _http(_: Request, exc: StarletteHTTPException):
        resp = error(exc.status_code, "not_found" if exc.status_code == 404 else "http_error", str(exc.detail))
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
                      page: Annotated[int, Query(ge=1)] = 1, page_size: Annotated[int, Query(ge=1, le=50)] = 12):
        return reply(request, db().list_heritage(locale=locale, category=category, province=province, period=period, style=style, q=q, sort=sort, page=page, page_size=page_size))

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
    def list_articles(request: Request, locale: LocaleQ = "fa", page: Annotated[int, Query(ge=1)] = 1, page_size: Annotated[int, Query(ge=1, le=50)] = 12):
        return reply(request, {"items": [], "pagination": {"page": page, "page_size": page_size, "total": 0}})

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
