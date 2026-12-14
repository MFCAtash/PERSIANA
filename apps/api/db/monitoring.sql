-- Monitoring reports table (POST /api/v1/vitals; docs/MONITORING.fa.md).
-- Operational telemetry ONLY: this is NOT part of the content-derived schema of docs/data-model.md
-- (ADR-0001) and the seed never writes it. Storage is opt-in and off by default; only a configured
-- sink ever inserts a row. Migration 0002 creates the table; the API inserts and
-- `python -m persiana_api.reports` reads/summarises/prunes it.

CREATE TABLE monitoring_reports (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    received_at timestamptz NOT NULL DEFAULT now(),
    kind        text NOT NULL CHECK (kind IN ('vitals', 'error')),
    path        text NOT NULL CHECK (path LIKE '/%' AND length(path) <= 200),
    metrics     jsonb NOT NULL DEFAULT '{}'::jsonb,
    message     text,
    stack       text,
    digest      text
);
CREATE INDEX monitoring_reports_received_idx ON monitoring_reports (received_at DESC);
CREATE INDEX monitoring_reports_path_idx ON monitoring_reports (path, received_at DESC);
