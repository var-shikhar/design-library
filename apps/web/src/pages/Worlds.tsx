import { Link, useParams } from 'react-router-dom';
import { api } from '../api.ts';
import { CardGrid, ErrorBox, Facts, Loading, PageHead, Section, useLoad } from '../ui.tsx';

export function Worlds() {
  const res = useLoad(() => api('/worlds'), []);
  return (
    <>
      <PageHead eyebrow="Library / design worlds" title="Design worlds" lead="Broad visual languages. Administrators can edit them without changing code." count={res.data?.items?.length ?? null} countLabel="worlds" />
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <Loading /> : (
        <ul className="world-index">
          {(res.data?.items ?? []).map((w: any, i: number) => (
            <li key={w.slug}>
              <Link to={`/worlds/${w.slug}`}>
                <span className="world-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="world-name">{w.name}</span>
                <span className="world-desc">{w.description}</span>
                <span className="world-count">{w.reference_count} ref · {w.component_count} cmp</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function WorldDetail() {
  const { slug = '' } = useParams();
  const w = useLoad(() => api(`/worlds/${encodeURIComponent(slug)}`, { query: { detail_level: 3 } }), [slug]);
  const profile = useLoad(() => api(`/worlds/${encodeURIComponent(slug)}/profile`), [slug]);
  if (w.error) return <ErrorBox error={w.error} />;
  if (!w.data) return <Loading />;
  const d = w.data;
  return (
    <>
      <p><Link to="/worlds">← Design worlds</Link></p>
      <h1>{d.name}</h1>
      <p className="lead">{d.description}</p>
      <div className="two-col">
        <Section title="Characteristics"><Facts data={d.characteristics} /></Section>
        <Section title="Where it fits"><Facts data={{ typical_industries: d.typical_industries, applications: d.applications }} /></Section>
      </div>
      {d.anti_patterns?.length ? <Section title="Avoid"><Facts data={d.anti_patterns} /></Section> : null}
      {profile.data?.knowledge?.length ? (
        <Section title="Patterns and guidance in this world">
          <ul>{profile.data.knowledge.map((k: any) => <li key={k.kind + k.slug}><strong>{k.name}</strong> <span className="muted">({k.kind.replace(/_/g, ' ')})</span>: {k.summary}</li>)}</ul>
        </Section>
      ) : null}
      <Section title="Examples">
        {d.examples?.length ? <CardGrid items={d.examples.map((e: any) => ({ ...e, type: 'component' }))} /> : <p className="muted">No approved components in this world yet.</p>}
      </Section>
    </>
  );
}
