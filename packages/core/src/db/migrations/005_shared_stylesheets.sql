-- Shared stylesheets: one compiled stylesheet per source kit (for example HyperUI's Tailwind build),
-- kept in the database so live previews work on hosts whose file storage is wiped on restart.
-- Components point at one with manifest.implementation.stylesheet = <key>.

CREATE TABLE shared_stylesheets (
  key          text PRIMARY KEY,
  css          text NOT NULL,
  sha256       text NOT NULL,
  source_url   text,
  licence      text,
  attribution  text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
