"""Configuration from environment variables (twelve-factor). No secrets are needed: the API is read-only and the data are public."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]


@dataclass(frozen=True)
class Settings:
    content_dir: Path = field(default_factory=lambda: Path(os.environ.get("PERSIANA_CONTENT_DIR", REPO_ROOT / "content")))
    openapi_path: Path = field(default_factory=lambda: Path(os.environ.get("PERSIANA_OPENAPI", REPO_ROOT / "api" / "openapi.yaml")))
    # comma-separated origins allowed to call the API from a browser (the static site normally calls it same-origin or via the proxy)
    cors_origins: tuple[str, ...] = field(default_factory=lambda: tuple(o.strip() for o in os.environ.get("PERSIANA_CORS_ORIGINS", "").split(",") if o.strip()))
    cache_seconds: int = field(default_factory=lambda: int(os.environ.get("PERSIANA_CACHE_SECONDS", "60")))
    # data source: "file" (default, always works) or "postgres" (ADR-0001 derived index; falls back to files if unreachable)
    repository: str = field(default_factory=lambda: os.environ.get("PERSIANA_REPOSITORY", "file").strip().lower())
    database_url: str | None = field(default_factory=lambda: os.environ.get("PERSIANA_DATABASE_URL") or None)
    db_pool_size: int = field(default_factory=lambda: int(os.environ.get("PERSIANA_DB_POOL_SIZE", "4")))
    # the in-process cache of the derived index (published sites); a re-seed is picked up after this many seconds
    db_cache_seconds: float = field(default_factory=lambda: float(os.environ.get("PERSIANA_DB_CACHE_SECONDS", "60")))
