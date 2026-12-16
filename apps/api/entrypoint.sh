#!/bin/sh
# Container entrypoint (compose.prod.yml / compose.staging.yml).
#
# The default command is uvicorn; this wrapper only adds the PostgreSQL bootstrap when it is asked for:
#
#   PERSIANA_RUN_MIGRATIONS=1 PERSIANA_DATABASE_URL=postgresql://user:pass@db:5432/persiana
#
# It then runs `alembic upgrade head` and seeds the derived index (ADR-0001) from PERSIANA_CONTENT_DIR
# before starting the API. The API itself falls back to the file repository when the database is
# unreachable (ADR-0018), so a migration failure never leaves the service dead — but it is not hidden
# either: `set -e` stops the container so the orchestrator can surface it.
#
# Alembic talks to SQLAlchemy and needs the driver form (postgresql+psycopg://); the API and seed use the
# plain libpq form (postgresql://). The three lines below convert between them.
set -e
cd /srv/app

if [ "${PERSIANA_RUN_MIGRATIONS:-0}" = "1" ] && [ -n "${PERSIANA_DATABASE_URL:-}" ]; then
  case "$PERSIANA_DATABASE_URL" in
    *+*) alembic_url="$PERSIANA_DATABASE_URL" ;;
    *) alembic_url="$(printf '%s' "$PERSIANA_DATABASE_URL" | sed 's|^postgresql://|postgresql+psycopg://|')" ;;
  esac
  echo "entrypoint: alembic upgrade head"
  PERSIANA_DATABASE_URL="$alembic_url" alembic upgrade head
  echo "entrypoint: seeding the derived index from ${PERSIANA_CONTENT_DIR:-/srv/content}"
  python -m persiana_api.seed --content-dir "${PERSIANA_CONTENT_DIR:-/srv/content}" --database-url "$PERSIANA_DATABASE_URL"
fi

exec "$@"
