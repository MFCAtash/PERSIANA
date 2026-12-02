"""The data source the HTTP layer talks to. Today: files in content/ loaded into memory (`FileRepository`).
Tomorrow: a PostgreSQL/PostGIS implementation of the same `Index` methods (docs/data-model.md, db/). The HTTP layer does not change."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from .content import Skipped, load_all
from .queries import Index


@dataclass(frozen=True)
class FileRepository:
    content_dir: Path
    index: Index
    skipped: tuple[Skipped, ...]

    @classmethod
    def load(cls, content_dir: Path) -> "FileRepository":
        sites, skipped = load_all(content_dir)
        return cls(content_dir, Index(sites), tuple(skipped))

    @property
    def ready(self) -> bool:
        """Ready = the content directory exists. An empty index is valid (nothing is published yet)."""
        return (self.content_dir / "heritage").is_dir()
