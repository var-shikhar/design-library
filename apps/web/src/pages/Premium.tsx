import { Link } from 'react-router-dom';
import { api, atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { ErrorBox, useLoad } from '../ui.tsx';
import { ComponentCard, useCategoryNames } from './Library.tsx';
import type { Card } from '../api.ts';

interface SiteCard { id: string; name: string; url: string; site: string; style?: { line: string } | null }

/**
 * Premium: UI that does not look like every other AI-made site. Our own motion components (CSS and SVG
 * only, quick to load), and live sites with real movement to study on their own pages.
 */
export function Premium() {
  const { user } = useSession();
  const curator = atLeast(user, 'curator');
  const label = useCategoryNames();
  const ours = useLoad(() => api<{ items: Card[]; total: number }>('/components', { query: { tags: 'premium', has_code: true, include_unapproved: curator || undefined, limit: 100 } }), [curator]);
  const sites = useLoad(() => api<{ items: SiteCard[]; total: number }>('/discover', { query: { motion: true, limit: 12 } }), []);
  const items = ours.data?.items ?? [];
  const waiting = items.filter((c: any) => c.status && c.status !== 'approved').length;
  return (
    <div className="linkouts premium">
      <header className="gallery-head">
        <p className="eyebrow">Premium</p>
        <h1>UI that does not look like everyone else's</h1>
        <p className="lead">Signature motion for portfolios and brand sites: our own components to copy, and live sites to study. Every effect here is plain CSS or SVG, so it loads fast and calms down for people who ask for less motion.</p>
      </header>
      <section aria-labelledby="pm-ours">
        <h2 id="pm-ours">Our premium components</h2>
        {curator && waiting > 0 && <p className="muted small">{waiting} still wait in the <Link to="/curation">review queue</Link>; visitors see them once approved.</p>}
        <ErrorBox error={ours.error} />
        {items.length ? <ul className="cgrid">{items.map((c, i) => <ComponentCard key={c.id} c={c} label={label} i={i} />)}</ul>
          : !ours.loading && <p className="muted">The first premium components are on their way.</p>}
      </section>
      <section aria-labelledby="pm-sites">
        <h2 id="pm-sites">Sites with real motion</h2>
        <p className="muted small">{sites.data?.total ?? ''} sites in Discover use 3D, GSAP, Lottie, page transitions or smooth scrolling. Study them on their own sites; we copy nothing. <Link to="/discover?motion=1">See them all</Link>.</p>
        <ErrorBox error={sites.error} />
        <ul className="pm-sites">
          {(sites.data?.items ?? []).map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noreferrer noopener nofollow"><strong>{s.name}</strong> <span className="muted small">{s.site} ↗</span></a>
              {s.style?.line && <p className="muted small">{s.style.line}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
