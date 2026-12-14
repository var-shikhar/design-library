-- Design Intelligence Library: foundation schema.
-- Every row that carries design knowledge keeps provenance and review status.

-- array_to_string is only STABLE, so generated search columns use this wrapper.
CREATE OR REPLACE FUNCTION dil_arr_text(a text[]) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$ SELECT coalesce(array_to_string(a, ' '), '') $$;

CREATE TABLE id_counters (
  prefix text PRIMARY KEY,
  value  integer NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION next_id(p text) RETURNS text AS $$
DECLARE v integer;
BEGIN
  INSERT INTO id_counters(prefix, value) VALUES (p, 1)
  ON CONFLICT (prefix) DO UPDATE SET value = id_counters.value + 1
  RETURNING value INTO v;
  RETURN p || '-' || lpad(v::text, 4, '0');
END $$ LANGUAGE plpgsql;

-- Editable taxonomy: disciplines, industries, component categories, interaction
-- categories, anti-pattern categories, page types, frameworks and free tags.
CREATE TABLE taxonomy_terms (
  kind        text NOT NULL,
  slug        text NOT NULL,
  name        text NOT NULL,
  description text NOT NULL DEFAULT '',
  parent_slug text,
  data        jsonb NOT NULL DEFAULT '{}',
  sort        integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, slug),
  CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

CREATE TABLE design_worlds (
  slug             text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text NOT NULL,
  description      text NOT NULL,
  characteristics  jsonb NOT NULL DEFAULT '{}',
  typical_industries text[] NOT NULL DEFAULT '{}',
  applications     text[] NOT NULL DEFAULT '{}',
  anti_patterns    text[] NOT NULL DEFAULT '{}',
  related          text[] NOT NULL DEFAULT '{}',
  sort             integer NOT NULL DEFAULT 0,
  search           tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(description,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(characteristics::text,'')), 'C')
  ) STORED,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX design_worlds_search ON design_worlds USING gin(search);

CREATE TABLE sources (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind           text NOT NULL CHECK (kind IN ('url','file','repository','api','agent')),
  url            text,
  normalized_url text,
  title          text,
  import_method  text NOT NULL,
  rights         jsonb NOT NULL DEFAULT '{}',
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sources_normalized_url ON sources(normalized_url);

CREATE TABLE imports (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  method      text NOT NULL,
  status      text NOT NULL DEFAULT 'queued'
              CHECK (status IN ('queued','running','completed','partial','failed','cancelled')),
  input       jsonb NOT NULL,
  options     jsonb NOT NULL DEFAULT '{}',
  source_id   uuid REFERENCES sources(id),
  reference_id text,
  parent_id   uuid REFERENCES imports(id),
  error       jsonb,
  attempts    integer NOT NULL DEFAULT 0,
  created_by  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX imports_created ON imports(created_at DESC);

CREATE TABLE import_stages (
  import_id   uuid NOT NULL REFERENCES imports(id) ON DELETE CASCADE,
  stage       text NOT NULL,
  ordinal     integer NOT NULL,
  status      text NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','running','completed','skipped','failed','cancelled')),
  started_at  timestamptz,
  finished_at timestamptz,
  detail      jsonb NOT NULL DEFAULT '{}',
  error       jsonb,
  PRIMARY KEY (import_id, stage)
);

-- Postgres-backed job queue (SELECT ... FOR UPDATE SKIP LOCKED). No Redis needed.
CREATE TABLE jobs (
  id           bigserial PRIMARY KEY,
  type         text NOT NULL,
  payload      jsonb NOT NULL DEFAULT '{}',
  status       text NOT NULL DEFAULT 'queued'
               CHECK (status IN ('queued','running','done','failed','cancelled')),
  run_at       timestamptz NOT NULL DEFAULT now(),
  attempts     integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 3,
  locked_at    timestamptz,
  locked_by    text,
  last_error   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  finished_at  timestamptz
);
CREATE INDEX jobs_ready ON jobs(status, run_at) WHERE status = 'queued';

CREATE TABLE "references" (
  id            text PRIMARY KEY DEFAULT next_id('REF'),
  source_id     uuid REFERENCES sources(id),
  import_id     uuid REFERENCES imports(id),
  title         text NOT NULL,
  url           text,
  summary       text NOT NULL DEFAULT '',
  status        text NOT NULL DEFAULT 'discovered',
  is_sample     boolean NOT NULL DEFAULT false,
  restricted    boolean NOT NULL DEFAULT false,
  primary_world text REFERENCES design_worlds(slug),
  worlds        text[] NOT NULL DEFAULT '{}',
  industries    text[] NOT NULL DEFAULT '{}',
  disciplines   text[] NOT NULL DEFAULT '{}',
  page_types    text[] NOT NULL DEFAULT '{}',
  tags          text[] NOT NULL DEFAULT '{}',
  analysis      jsonb NOT NULL DEFAULT '{}',
  scores        jsonb NOT NULL DEFAULT '{}',
  quality       numeric(5,2),
  capture       jsonb NOT NULL DEFAULT '{}',
  captured_at   timestamptz,
  search        tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(summary,'')), 'B') ||
    setweight(to_tsvector('english', dil_arr_text(worlds || industries || disciplines || page_types || tags)), 'B') ||
    setweight(to_tsvector('english', coalesce(analysis->>'summary','')), 'C')
  ) STORED,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX references_search ON "references" USING gin(search);
CREATE INDEX references_status ON "references"(status);

CREATE TABLE pages (
  id           text PRIMARY KEY DEFAULT next_id('PG'),
  reference_id text NOT NULL REFERENCES "references"(id) ON DELETE CASCADE,
  url          text,
  title        text,
  ordinal      integer NOT NULL DEFAULT 0,
  html_key     text,
  inspection   jsonb NOT NULL DEFAULT '{}',
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE captures (
  id            bigserial PRIMARY KEY,
  page_id       text NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  viewport      text NOT NULL,
  width         integer NOT NULL,
  height        integer NOT NULL,
  engine        text NOT NULL,
  screenshot_key text,
  detail        jsonb NOT NULL DEFAULT '{}',
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE segments (
  id           text PRIMARY KEY DEFAULT next_id('SEG'),
  page_id      text NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  reference_id text NOT NULL REFERENCES "references"(id) ON DELETE CASCADE,
  parent_id    text REFERENCES segments(id) ON DELETE SET NULL,
  ordinal      integer NOT NULL DEFAULT 0,
  label        text NOT NULL,
  category     text NOT NULL,
  dom_path     text NOT NULL,
  confidence   numeric(4,3) NOT NULL DEFAULT 0,
  evidence     jsonb NOT NULL DEFAULT '[]',
  bbox         jsonb,
  html_key     text,
  text_summary text NOT NULL DEFAULT '',
  origin       text NOT NULL DEFAULT 'detected' CHECK (origin IN ('detected','split','merged','manual')),
  status       text NOT NULL DEFAULT 'active' CHECK (status IN ('active','superseded','deleted')),
  component_id text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX segments_reference ON segments(reference_id, status);

CREATE TABLE components (
  id             text PRIMARY KEY DEFAULT next_id('CMP'),
  name           text NOT NULL,
  description    text NOT NULL DEFAULT '',
  category       text NOT NULL,
  primary_world  text REFERENCES design_worlds(slug),
  worlds         text[] NOT NULL DEFAULT '{}',
  industries     text[] NOT NULL DEFAULT '{}',
  disciplines    text[] NOT NULL DEFAULT '{}',
  interactions   text[] NOT NULL DEFAULT '{}',
  tags           text[] NOT NULL DEFAULT '{}',
  frameworks     text[] NOT NULL DEFAULT '{}',
  devices        text[] NOT NULL DEFAULT '{desktop,tablet,mobile}',
  reference_id   text REFERENCES "references"(id) ON DELETE SET NULL,
  segment_id     text REFERENCES segments(id) ON DELETE SET NULL,
  status         text NOT NULL DEFAULT 'discovered',
  reconstruction_status text NOT NULL
                 CHECK (reconstruction_status IN ('original_authorised','independently_reconstructed',
                        'partially_reconstructed','reference_only','human_authored')),
  responsive     boolean NOT NULL DEFAULT false,
  interactive    boolean NOT NULL DEFAULT false,
  is_sample      boolean NOT NULL DEFAULT false,
  restricted     boolean NOT NULL DEFAULT false,
  manifest       jsonb NOT NULL DEFAULT '{}',
  analysis       jsonb NOT NULL DEFAULT '{}',
  scores         jsonb NOT NULL DEFAULT '{}',
  validation     jsonb NOT NULL DEFAULT '{}',
  quality        numeric(5,2),
  version        integer NOT NULL DEFAULT 1,
  search         tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(category,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(description,'')), 'B') ||
    setweight(to_tsvector('english', dil_arr_text(worlds || industries || disciplines || interactions || tags)), 'B') ||
    setweight(to_tsvector('english', coalesce(analysis->>'summary','')), 'C')
  ) STORED,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX components_search ON components USING gin(search);
CREATE INDEX components_status ON components(status, category);

CREATE TABLE component_variants (
  id           text PRIMARY KEY DEFAULT next_id('VAR'),
  component_id text NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  slug         text NOT NULL,
  name         text NOT NULL,
  description  text NOT NULL DEFAULT '',
  differences  jsonb NOT NULL DEFAULT '{}',
  is_default   boolean NOT NULL DEFAULT false,
  UNIQUE (component_id, slug)
);

-- Files that make up a package. Bytes live in object storage; rows are authoritative.
CREATE TABLE artifacts (
  id          text PRIMARY KEY DEFAULT next_id('ART'),
  owner_type  text NOT NULL CHECK (owner_type IN ('reference','component','composition','token_set','knowledge')),
  owner_id    text NOT NULL,
  kind        text NOT NULL,
  path        text NOT NULL,
  media_type  text NOT NULL,
  storage_key text NOT NULL,
  size        integer NOT NULL,
  sha256      text NOT NULL,
  variant     text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_type, owner_id, path)
);
CREATE INDEX artifacts_owner ON artifacts(owner_type, owner_id);

CREATE TABLE token_sets (
  id          text PRIMARY KEY DEFAULT next_id('TOK'),
  name        text NOT NULL,
  owner_type  text,
  owner_id    text,
  tokens      jsonb NOT NULL,
  observed    boolean NOT NULL DEFAULT true,
  is_sample   boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE component_tokens (
  component_id text NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  token_set_id text NOT NULL REFERENCES token_sets(id) ON DELETE CASCADE,
  refs         text[] NOT NULL DEFAULT '{}',
  PRIMARY KEY (component_id, token_set_id)
);

CREATE TABLE dependencies (
  id           bigserial PRIMARY KEY,
  component_id text NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  kind         text NOT NULL CHECK (kind IN ('npm','font','asset','token','component','css')),
  name         text NOT NULL,
  version      text,
  required     boolean NOT NULL DEFAULT true,
  available    boolean NOT NULL DEFAULT true,
  detail       jsonb NOT NULL DEFAULT '{}'
);

CREATE TABLE provenance_records (
  owner_type      text NOT NULL,
  owner_id        text NOT NULL,
  source_url      text,
  capture_date    timestamptz,
  import_method   text,
  original_author text,
  licence         text,
  permission_status text NOT NULL DEFAULT 'unknown'
                  CHECK (permission_status IN ('unknown','not_granted','granted','public_licence','owned','sample')),
  asset_ownership text,
  reconstruction_status text,
  modifications   jsonb NOT NULL DEFAULT '[]',
  attribution     text,
  restrictions    jsonb NOT NULL DEFAULT '[]',
  updated_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_type, owner_id)
);

-- Patterns, interaction patterns and anti-patterns as curated knowledge entries.
CREATE TABLE knowledge_entries (
  id          text PRIMARY KEY DEFAULT next_id('KNW'),
  kind        text NOT NULL CHECK (kind IN ('pattern','interaction','anti_pattern','principle')),
  slug        text NOT NULL,
  name        text NOT NULL,
  category    text NOT NULL,
  summary     text NOT NULL,
  guidance    jsonb NOT NULL DEFAULT '{}',
  worlds      text[] NOT NULL DEFAULT '{}',
  tags        text[] NOT NULL DEFAULT '{}',
  status      text NOT NULL DEFAULT 'approved',
  search      tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(category,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(summary,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(guidance::text,'')), 'C')
  ) STORED,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, slug)
);
CREATE INDEX knowledge_search ON knowledge_entries USING gin(search);

CREATE TABLE compositions (
  id          text PRIMARY KEY DEFAULT next_id('CPN'),
  brief       text NOT NULL,
  direction   jsonb NOT NULL DEFAULT '{}',
  manifest    jsonb NOT NULL,
  validation  jsonb NOT NULL DEFAULT '{}',
  created_by  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE review_events (
  id          bigserial PRIMARY KEY,
  target_type text NOT NULL,
  target_id   text NOT NULL,
  from_status text,
  to_status   text NOT NULL,
  actor       text NOT NULL,
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX review_events_target ON review_events(target_type, target_id);

CREATE TABLE audit_log (
  id          bigserial PRIMARY KEY,
  actor       text NOT NULL,
  action      text NOT NULL,
  target_type text,
  target_id   text,
  detail      jsonb NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_created ON audit_log(created_at DESC);

CREATE TABLE api_keys (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  role        text NOT NULL CHECK (role IN ('reader','agent','curator','admin')),
  prefix      text NOT NULL,
  hash        text NOT NULL UNIQUE,
  revoked     boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);

CREATE TABLE settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_cache (
  key        text PRIMARY KEY,
  provider   text NOT NULL,
  model      text NOT NULL,
  task       text NOT NULL,
  result     jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
