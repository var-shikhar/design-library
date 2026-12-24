-- The owner retired the public component gallery on 24 Dec 2026 ("the components tab is not needed, we can
-- remove that, and all its components"). The library's components are archived, not deleted: each one's
-- earlier status is kept in component_archive so the owner can bring them back with Owner > Maintenance >
-- "Restore the archived components". Only the library's own workspace is touched; customers' workspaces
-- keep their components. This runs once, like every migration, so a restore is never undone by a restart.

CREATE TABLE component_archive (
  component_id text PRIMARY KEY REFERENCES components(id) ON DELETE CASCADE,
  prior_status text NOT NULL,
  batch        text NOT NULL,
  archived_at  timestamptz NOT NULL DEFAULT now()
);

INSERT INTO component_archive (component_id, prior_status, batch)
  SELECT id, status, 'gallery-retired-2026-12-24' FROM components
   WHERE workspace_id = 'WSP-0001' AND status <> 'archived';

INSERT INTO review_events (target_type, target_id, from_status, to_status, actor, note)
  SELECT 'component', a.component_id, a.prior_status, 'archived', 'owner-request',
         'Component gallery retired at the owner''s request (24 Dec 2026). Restorable from Owner > Maintenance.'
    FROM component_archive a WHERE a.batch = 'gallery-retired-2026-12-24';

UPDATE components c SET status = 'archived', updated_at = now()
  FROM component_archive a
 WHERE a.component_id = c.id AND a.batch = 'gallery-retired-2026-12-24';

INSERT INTO audit_log (actor, action, target_type, detail)
  SELECT 'owner-request', 'components.archive_gallery', 'component',
         jsonb_build_object('archived', count(*), 'batch', 'gallery-retired-2026-12-24',
                            'by_prior_status', coalesce((SELECT jsonb_object_agg(prior_status, n) FROM
                              (SELECT prior_status, count(*) AS n FROM component_archive GROUP BY prior_status) s), '{}'::jsonb))
    FROM component_archive;
