import { Link, useParams } from 'react-router-dom';
import { api } from '../api.ts';
import { CardGrid, ErrorBox, Facts, Loading, Section, useLoad } from '../ui.tsx';

export function Worlds() {
  const res = useLoad(() => api('/worlds'), []);
  return (
    <>
      <h1>Design worlds</h1>
      <p className="lead">Sixteen broad visual languages. Administrators can edit them without changing code.</p>
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <Loading /> : (
        <ul className="list-cards">
          {(res.data?.items ?? []).map((w: any) => (
            <li key={w.slug} className="panel">
              <h2><Link to={`/worlds/${w.slug}`}>{w.name}</Link></h2>
              <p>{w.description}</p>
              <p className="muted">{w.reference_count} references · {w.component_count} components</p>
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
