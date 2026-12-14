-- PERSIANA database schema (PostgreSQL 16 + PostGIS 3). Implements docs/data-model.md.
-- The database is a DERIVED INDEX of content/ (ADR-0001): rows come only from `python -m persiana_api.seed`, never by hand.
-- Ids are deterministic UUIDv5 values computed by the seed, so a re-seed upserts instead of duplicating.
-- NOT executed where it was written (no PostgreSQL there). tests/test_schema_lint.py only checks that it matches docs/data-model.md;
-- the first real run is `alembic upgrade head` against a PostgreSQL server (apps/api/README.md).

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TYPE category_t   AS ENUM ('cultural', 'natural', 'intangible', 'tentative');
CREATE TYPE status_t     AS ENUM ('draft', 'reviewed', 'published');
CREATE TYPE confidence_t AS ENUM ('confirmed', 'probable', 'disputed', 'unverified');
CREATE TYPE fact_kind_t  AS ENUM ('disputed', 'state_party_statement', 'legend');
CREATE TYPE media_type_t AS ENUM ('image', 'video');

-- taxonomies ------------------------------------------------------------------
CREATE TABLE provinces (
    id      uuid PRIMARY KEY,
    slug    text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
    name    jsonb NOT NULL CHECK (name ? 'fa' AND name ? 'en'),
    geojson jsonb
);
CREATE TABLE historical_periods (
    id        uuid PRIMARY KEY,
    slug      text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
    name      jsonb NOT NULL CHECK (name ? 'fa' AND name ? 'en'),
    summary   jsonb,
    from_year integer,
    to_year   integer,
    CHECK (from_year IS NULL OR to_year IS NULL OR from_year <= to_year)
);
CREATE TABLE architecture_styles (
    id   uuid PRIMARY KEY,
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
    name jsonb NOT NULL CHECK (name ? 'fa' AND name ? 'en')
);
CREATE TABLE architectural_elements (
    id      uuid PRIMARY KEY,
    slug    text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
    name    jsonb NOT NULL CHECK (name ? 'fa' AND name ? 'en'),
    summary jsonb
);
CREATE TABLE heritage_criteria (
    id   uuid PRIMARY KEY,
    code text NOT NULL UNIQUE CHECK (code ~ '^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$'),
    text jsonb
);

-- sites -----------------------------------------------------------------------
CREATE TABLE heritage_sites (
    id             uuid PRIMARY KEY,
    slug           text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),  -- the folder name in content/heritage; used by the API and the URLs
    slug_fa        text,
    slug_en        text,
    unesco_id      integer NOT NULL UNIQUE,
    name           jsonb NOT NULL CHECK (name ? 'fa' AND name ? 'en'),
    other_names    jsonb NOT NULL DEFAULT '[]'::jsonb,
    order_in_atlas integer,
    chapter        text,
    category       category_t NOT NULL,
    unesco_year    integer CHECK (unesco_year IS NULL OR unesco_year >= 1978),
    serial         boolean,
    criteria       text[] NOT NULL DEFAULT '{}',
    title          jsonb,
    summary        jsonb,
    body           jsonb,
    voice          text,
    status         status_t NOT NULL,
    point          geography(Point, 4326),
    area_ha        numeric,
    buffer_ha      numeric,
    province_id    uuid REFERENCES provinces (id),
    period_id      uuid REFERENCES historical_periods (id),
    style_id       uuid REFERENCES architecture_styles (id),
    verified       boolean NOT NULL DEFAULT false,
    confidence     confidence_t NOT NULL DEFAULT 'unverified',
    verified_at    date,
    verified_by    text,
    search_text    text NOT NULL DEFAULT '',   -- normalizeFa(name + other names + summary + body), computed by the seed
    name_norm      text NOT NULL DEFAULT '',   -- normalizeFa(names), for trigram matching
    search_vector  tsvector GENERATED ALWAYS AS (to_tsvector('simple', search_text)) STORED,
    -- data-model rule: published => verified
    CONSTRAINT published_is_verified CHECK (status <> 'published' OR verified)
);
CREATE TABLE site_criteria (
    site_id      uuid NOT NULL REFERENCES heritage_sites (id) ON DELETE CASCADE,
    criterion_id uuid NOT NULL REFERENCES heritage_criteria (id),
    PRIMARY KEY (site_id, criterion_id)
);
CREATE TABLE heritage_components (
    id         uuid PRIMARY KEY,
    site_id    uuid NOT NULL REFERENCES heritage_sites (id) ON DELETE CASCADE,
    slug       text NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
    name       jsonb NOT NULL CHECK (name ? 'fa' AND name ? 'en'),
    province   text,
    city       text,
    period     text,
    short_text jsonb,
    point      geography(Point, 4326),
    ord        integer NOT NULL,
    verified   boolean NOT NULL DEFAULT false,
    confidence confidence_t NOT NULL DEFAULT 'unverified',
    UNIQUE (site_id, slug)
);
CREATE TABLE element_sites (
    element_id uuid NOT NULL REFERENCES architectural_elements (id) ON DELETE CASCADE,
    site_id    uuid NOT NULL REFERENCES heritage_sites (id) ON DELETE CASCADE,
    PRIMARY KEY (element_id, site_id)
);

-- articles --------------------------------------------------------------------
CREATE TABLE articles (
    id           uuid PRIMARY KEY,
    slug_fa      text,
    slug_en      text,
    title        jsonb NOT NULL,
    body         jsonb,
    category     text,
    published_at date,
    status       status_t NOT NULL DEFAULT 'draft'
);

-- media, sources, notes -------------------------------------------------------
CREATE TABLE media (
    id          uuid PRIMARY KEY,
    type        media_type_t NOT NULL,
    path        text NOT NULL,
    alt         jsonb NOT NULL,
    caption     jsonb,
    author      text NOT NULL CHECK (author <> ''),
    license     text NOT NULL CHECK (license <> ''),
    license_url text,
    source_url  text,
    attribution text,
    width       integer,
    height      integer,
    blur        text,
    role        text,
    ord         integer NOT NULL DEFAULT 0,   -- position within the work's media.yaml: the hero (role='hero') and the gallery keep file order
    site_id     uuid REFERENCES heritage_sites (id) ON DELETE CASCADE
);
CREATE TABLE sources (
    id     uuid PRIMARY KEY,
    title  text NOT NULL,
    author text,
    year   integer,
    url    text,
    tier   smallint NOT NULL CHECK (tier BETWEEN 1 AND 5)
);
CREATE TABLE site_sources (
    site_id     uuid NOT NULL REFERENCES heritage_sites (id) ON DELETE CASCADE,
    source_id   uuid NOT NULL REFERENCES sources (id),
    accessed_at date,
    ord         integer NOT NULL DEFAULT 0,   -- position within the work's frontmatter sources list
    PRIMARY KEY (site_id, source_id)
);
CREATE TABLE fact_notes (
    id        uuid PRIMARY KEY,
    site_id   uuid NOT NULL REFERENCES heritage_sites (id) ON DELETE CASCADE,
    section   text,
    kind      fact_kind_t NOT NULL,
    text      jsonb NOT NULL,
    source_id uuid REFERENCES sources (id)
);

-- indexes (docs/data-model.md "Indexes") ----------------------------------------
CREATE INDEX heritage_sites_search_gin   ON heritage_sites USING gin (search_vector);
CREATE INDEX heritage_sites_name_trgm    ON heritage_sites USING gin (name_norm gin_trgm_ops);
CREATE INDEX heritage_sites_point_gist   ON heritage_sites USING gist (point);
CREATE INDEX heritage_components_point_gist ON heritage_components USING gist (point);
CREATE INDEX heritage_sites_category_idx ON heritage_sites (category);
CREATE INDEX heritage_sites_province_idx ON heritage_sites (province_id);
CREATE INDEX heritage_sites_period_idx   ON heritage_sites (period_id);
CREATE INDEX heritage_sites_style_idx    ON heritage_sites (style_id);
CREATE INDEX heritage_sites_status_idx   ON heritage_sites (status);
CREATE INDEX media_site_idx              ON media (site_id);
CREATE INDEX fact_notes_site_idx         ON fact_notes (site_id);
