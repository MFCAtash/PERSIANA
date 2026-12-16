"""The data source the HTTP layer talks to (ADR-0001: the database is a derived index of `content/`).

Two implementations of the same `Repository` interface:
  * `FileRepository` — the files in `content/` loaded into memory (`queries.Index`). Default, always available.
  * `PostgresRepository` (`postgres.py`) — the same records read from PostgreSQL + PostGIS.

`build_repository(settings)` chooses one. `PERSIANA_REPOSITORY=postgres` selects the database, but a
database that cannot be reached at start-up **falls back to the files** with a loud log line: the site
must keep serving. The HTTP layer is written against `Repository`, so it never changes.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol, runtime_checkable

from .content import Skipped, load_all
from .queries import Index
from .settings import Settings

log = logging.getLogger("persiana.repository")


@runtime_checkable
class Repository(Protocol):
    """The read surface of the API. `queries.Index` is the reference implementation of the shapes."""

    kind: str

    @property
    def ready(self) -> bool: ...

    def health(self) -> dict[str, str]: ...

    def search(self, q: str, locale: str = "fa", limit: int = 10) -> list[dict[str, Any]]: ...

    def list_heritage(self, *, locale: str = "fa", category: str | None = None, province: str | None = None, period: str | None = None,
                      style: str | None = None, q: str | None = None, sort: str = "name", page: int = 1, page_size: int = 12,
                      cursor: str | None = None) -> dict[str, Any]: ...

    def get_heritage(self, slug: str) -> dict[str, Any]: ...

    def components(self, slug: str) -> list[dict[str, Any]]: ...

    def provinces(self) -> list[dict[str, Any]]: ...

    def periods(self) -> list[dict[str, Any]]: ...

    def styles(self) -> list[dict[str, Any]]: ...

    def elements(self) -> list[dict[str, Any]]: ...

    def map_sites(self, locale: str = "fa") -> dict[str, Any]: ...

    def nearby(self, lng: float, lat: float, radius_km: float = 100, limit: int = 5, locale: str = "fa") -> list[dict[str, Any]]: ...


@dataclass(frozen=True)
class FileRepository:
    """The content files in memory. Keeps `index` public (tests and tooling use it) and forwards the API surface to it."""

    content_dir: Path
    index: Index
    skipped: tuple[Skipped, ...]
    kind: str = "file"

    @classmethod
    def load(cls, content_dir: Path) -> FileRepository:
        sites, skipped = load_all(content_dir)
        return cls(content_dir, Index(sites), tuple(skipped))

    @property
    def ready(self) -> bool:
        """Ready = the content directory exists. An empty index is valid (nothing is published yet)."""
        return (self.content_dir / "heritage").is_dir()

    # ---- the API surface, forwarded to the in-memory index -------------------------
    def health(self) -> dict[str, str]:
        return self.index.health()

    def search(self, q: str, locale: str = "fa", limit: int = 10) -> list[dict[str, Any]]:
        return self.index.search(q, locale, limit)  # type: ignore[arg-type]

    def list_heritage(self, **kw: Any) -> dict[str, Any]:
        return self.index.list_heritage(**kw)

    def get_heritage(self, slug: str) -> dict[str, Any]:
        return self.index.get_heritage(slug)

    def components(self, slug: str) -> list[dict[str, Any]]:
        return self.index.components(slug)

    def provinces(self) -> list[dict[str, Any]]:
        return self.index.provinces()

    def periods(self) -> list[dict[str, Any]]:
        return self.index.periods()

    def styles(self) -> list[dict[str, Any]]:
        return self.index.styles()

    def elements(self) -> list[dict[str, Any]]:
        return self.index.elements()

    def map_sites(self, locale: str = "fa") -> dict[str, Any]:
        return self.index.map_sites(locale)  # type: ignore[arg-type]

    def nearby(self, lng: float, lat: float, radius_km: float = 100, limit: int = 5, locale: str = "fa") -> list[dict[str, Any]]:
        return self.index.nearby(lng, lat, radius_km, limit, locale)  # type: ignore[arg-type]


def build_repository(settings: Settings) -> Repository:
    """`postgres` when asked AND reachable, otherwise the files. The fallback is logged, never silent."""
    if settings.repository == "postgres":
        if not settings.database_url:
            log.warning("PERSIANA_REPOSITORY=postgres but PERSIANA_DATABASE_URL is unset; using the content files")
        else:
            try:
                from .postgres import PostgresRepository  # local import: psycopg is only needed in this mode

                repo = PostgresRepository(settings.database_url, pool_size=settings.db_pool_size, ttl_seconds=settings.db_cache_seconds)
                repo.probe()  # opens the pool and runs SELECT 1
                log.info("repository: postgres (%s)", settings.database_url.split("@")[-1])
                return repo
            except Exception as exc:  # noqa: BLE001 - any failure means "cannot serve from the DB now"
                log.warning("postgres repository unavailable (%s: %s); falling back to the content files", type(exc).__name__, exc)
    return FileRepository.load(settings.content_dir)
