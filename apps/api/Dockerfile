# PERSIANA API image. Build from the REPOSITORY ROOT so content/ and api/openapi.yaml are inside the image:
#   docker build -f apps/api/Dockerfile -t persiana-api .
#
# The default image serves the file-derived index and needs no database (ADR-0018).
# Add --build-arg PERSIANA_INSTALL_DB=1 to also install the PostgreSQL extras (psycopg/SQLAlchemy/Alembic).
# The Alembic config and migrations are always copied (a few kB) so one image works with or without a
# database; compose.prod.yml sets the build arg and runs the entrypoint migrations.
FROM python:3.12-slim
ARG PERSIANA_INSTALL_DB=0
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PERSIANA_CONTENT_DIR=/srv/content PERSIANA_OPENAPI=/srv/api/openapi.yaml
WORKDIR /srv
# Pull current Debian security updates (libc6, openssl, shadow-utils, zstd) so the image does not ship
# base-layer packages with known HIGH/CRITICAL advisories.
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get -y upgrade \
 && rm -rf /var/lib/apt/lists/*
COPY apps/api/pyproject.toml /srv/app/pyproject.toml
COPY apps/api/persiana_api /srv/app/persiana_api
COPY apps/api/alembic.ini /srv/app/alembic.ini
COPY apps/api/migrations /srv/app/migrations
COPY apps/api/db /srv/app/db
RUN if [ "$PERSIANA_INSTALL_DB" = "1" ]; then pip install --no-cache-dir '/srv/app[db]'; else pip install --no-cache-dir /srv/app; fi
COPY apps/api/entrypoint.sh /srv/app/entrypoint.sh
COPY content/heritage /srv/content/heritage
COPY api/openapi.yaml /srv/api/openapi.yaml
# the API never serves image files: drop them from the image (content/heritage/*/images).
# Nothing at runtime installs packages, so also drop pip/setuptools: that removes their advisories and
# pip's vendored CycloneDX BOM (which lists its fork of setuptools 70.3.0 as an installed package).
RUN python -m pip uninstall -y pip setuptools \
 && find /srv/content -type d -name images -prune -exec rm -rf {} + \
 && chmod +x /srv/app/entrypoint.sh && useradd --system --no-create-home persiana
USER persiana
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/health/ready').status==200 else 1)"
ENTRYPOINT ["/srv/app/entrypoint.sh"]
CMD ["uvicorn", "persiana_api.app:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
