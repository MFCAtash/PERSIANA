# PERSIANA API image. Build from the REPOSITORY ROOT so content/ and api/openapi.yaml are inside the image:
#   docker build -f apps/api/Dockerfile -t persiana-api .
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PERSIANA_CONTENT_DIR=/srv/content PERSIANA_OPENAPI=/srv/api/openapi.yaml
WORKDIR /srv
COPY apps/api/pyproject.toml /srv/app/pyproject.toml
COPY apps/api/persiana_api /srv/app/persiana_api
RUN pip install --no-cache-dir /srv/app
COPY content/heritage /srv/content/heritage
COPY api/openapi.yaml /srv/api/openapi.yaml
# the API never serves image files: drop them from the image (content/heritage/*/images)
RUN find /srv/content -type d -name images -prune -exec rm -rf {} + && useradd --system --no-create-home persiana
USER persiana
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/health/ready').status==200 else 1)"
CMD ["uvicorn", "persiana_api.app:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
