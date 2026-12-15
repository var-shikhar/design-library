-- SaaS: workspaces (tenants), memberships, the platform owner, email checks, invites and usage.
--
-- WSP-0001 is the shared library. Its approved, unrestricted items can be read by everyone who may
-- read the library (anyone, when DIL_PUBLIC_READ is on). Every other workspace is private to its members.
-- Everything that existed before this migration belongs to the library, so nothing changes for it.

CREATE TABLE workspaces (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  slug        text NOT NULL,
  plan        text NOT NULL DEFAULT 'free',
  is_library  boolean NOT NULL DEFAULT false,
  suspended   boolean NOT NULL DEFAULT false,
  created_by  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX workspaces_slug ON workspaces (lower(slug));
CREATE UNIQUE INDEX workspaces_one_library ON workspaces (is_library) WHERE is_library;
INSERT INTO workspaces (id, name, slug, plan, is_library) VALUES ('WSP-0001', 'Design library', 'library', 'library', true);
INSERT INTO id_counters (prefix, value) VALUES ('WSP', 1) ON CONFLICT (prefix) DO UPDATE SET value = greatest(id_counters.value, 1);
ALTER TABLE workspaces ALTER COLUMN id SET DEFAULT next_id('WSP');

-- Roles now belong to a membership. users.role stays as the role in the library, for older readers.
CREATE TABLE memberships (
  workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id      text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role         text NOT NULL CHECK (role IN ('reader','curator','admin')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);
CREATE INDEX memberships_user ON memberships (user_id);
INSERT INTO memberships (workspace_id, user_id, role) SELECT 'WSP-0001', id, role FROM users;

-- The platform owner runs the service: the owner panel, every workspace's plan and suspension.
ALTER TABLE users ADD COLUMN is_owner boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN email_verified_at timestamptz;
UPDATE users SET is_owner = (role = 'admin'), email_verified_at = created_at;

ALTER TABLE sessions ADD COLUMN workspace_id text REFERENCES workspaces(id) ON DELETE SET NULL;

-- Tenant columns. Child rows (pages, captures, segments, variants, artifacts) follow their parent.
ALTER TABLE imports      ADD COLUMN workspace_id text NOT NULL DEFAULT 'WSP-0001' REFERENCES workspaces(id);
ALTER TABLE "references" ADD COLUMN workspace_id text NOT NULL DEFAULT 'WSP-0001' REFERENCES workspaces(id);
ALTER TABLE components   ADD COLUMN workspace_id text NOT NULL DEFAULT 'WSP-0001' REFERENCES workspaces(id);
ALTER TABLE token_sets   ADD COLUMN workspace_id text NOT NULL DEFAULT 'WSP-0001' REFERENCES workspaces(id);
ALTER TABLE api_keys     ADD COLUMN workspace_id text NOT NULL DEFAULT 'WSP-0001' REFERENCES workspaces(id) ON DELETE CASCADE;
ALTER TABLE audit_log    ADD COLUMN workspace_id text;
CREATE INDEX imports_workspace ON imports (workspace_id, created_at DESC);
CREATE INDEX references_workspace ON "references" (workspace_id, status);
CREATE INDEX components_workspace ON components (workspace_id, status);
CREATE INDEX token_sets_workspace ON token_sets (workspace_id);
CREATE INDEX audit_log_workspace ON audit_log (workspace_id, id DESC);

-- A row made from another row always lands in that row's workspace, whatever the inserting code says,
-- so the import pipeline can't place a team's capture in another team's library.
-- PL/pgSQL reads every field named in a condition, so each table gets its own small function.
CREATE OR REPLACE FUNCTION dil_ws_import() RETURNS trigger AS $$
DECLARE w text;
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    SELECT workspace_id INTO w FROM imports WHERE id = NEW.parent_id;
    IF w IS NOT NULL THEN NEW.workspace_id := w; END IF;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION dil_ws_reference() RETURNS trigger AS $$
DECLARE w text;
BEGIN
  IF NEW.import_id IS NOT NULL THEN
    SELECT workspace_id INTO w FROM imports WHERE id = NEW.import_id;
    IF w IS NOT NULL THEN NEW.workspace_id := w; END IF;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION dil_ws_component() RETURNS trigger AS $$
DECLARE w text;
BEGIN
  IF NEW.reference_id IS NOT NULL THEN
    SELECT workspace_id INTO w FROM "references" WHERE id = NEW.reference_id;
    IF w IS NOT NULL THEN NEW.workspace_id := w; END IF;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION dil_ws_token_set() RETURNS trigger AS $$
DECLARE w text;
BEGIN
  IF NEW.owner_type = 'reference' THEN
    SELECT workspace_id INTO w FROM "references" WHERE id = NEW.owner_id;
  ELSIF NEW.owner_type = 'component' THEN
    SELECT workspace_id INTO w FROM components WHERE id = NEW.owner_id;
  END IF;
  IF w IS NOT NULL THEN NEW.workspace_id := w; END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER imports_workspace BEFORE INSERT ON imports FOR EACH ROW EXECUTE FUNCTION dil_ws_import();
CREATE TRIGGER references_workspace BEFORE INSERT OR UPDATE OF import_id ON "references" FOR EACH ROW EXECUTE FUNCTION dil_ws_reference();
CREATE TRIGGER components_workspace BEFORE INSERT OR UPDATE OF reference_id ON components FOR EACH ROW EXECUTE FUNCTION dil_ws_component();
CREATE TRIGGER token_sets_workspace BEFORE INSERT OR UPDATE OF owner_id ON token_sets FOR EACH ROW EXECUTE FUNCTION dil_ws_token_set();

-- One-time links for checking an email address and for resetting a password. Only a hash is kept.
CREATE TABLE email_tokens (
  token_hash  text PRIMARY KEY,
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose     text NOT NULL CHECK (purpose IN ('verify','reset')),
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX email_tokens_user ON email_tokens (user_id, purpose);

CREATE TABLE invites (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  email       text NOT NULL,
  role        text NOT NULL CHECK (role IN ('reader','curator','admin')),
  token_hash  text NOT NULL UNIQUE,
  invited_by  text,
  expires_at  timestamptz NOT NULL,
  accepted_at timestamptz,
  revoked     boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX invites_workspace ON invites (workspace_id, created_at DESC);

-- Agent and API calls per workspace per day, for plan limits and the usage page.
CREATE TABLE usage_daily (
  workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  day          date NOT NULL,
  api_requests integer NOT NULL DEFAULT 0,
  PRIMARY KEY (workspace_id, day)
);
