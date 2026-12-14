-- Agent Design Library: components as visual references, variations, and relationships.

ALTER TABLE components ADD COLUMN variation text;
ALTER TABLE components ADD COLUMN source_type text NOT NULL DEFAULT 'website'
  CHECK (source_type IN ('website','upload','repository','manual','agent'));
ALTER TABLE components ADD COLUMN thumbnail_key text;
ALTER TABLE "references" ADD COLUMN thumbnail_key text;
CREATE INDEX components_reference ON components(reference_id);
CREATE INDEX components_variation ON components(category, variation);

-- Links between any two library items (references, components, knowledge entries, token sets).
-- 'auto' links are made by the importer; 'curator' links are added or confirmed by a person.
CREATE TABLE relations (
  id         bigserial PRIMARY KEY,
  from_type  text NOT NULL CHECK (from_type IN ('reference','component','knowledge','token_set')),
  from_id    text NOT NULL,
  to_type    text NOT NULL CHECK (to_type IN ('reference','component','knowledge','token_set')),
  to_id      text NOT NULL,
  relation   text NOT NULL CHECK (relation IN ('extracted_from','same_source','variation_of','alternative','similar',
                                               'same_world','uses_pattern','uses_interaction','uses_tokens','related')),
  origin     text NOT NULL DEFAULT 'auto' CHECK (origin IN ('auto','curator')),
  note       text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (from_type, from_id, to_type, to_id, relation)
);
CREATE INDEX relations_from ON relations(from_type, from_id);
CREATE INDEX relations_to ON relations(to_type, to_id);
