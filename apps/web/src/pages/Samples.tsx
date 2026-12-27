import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ErrorBox } from '../ui.tsx';
import { SitePrint, splitTitle, useLibrary, WallSkeleton, type Library, type Sample } from '../studio.tsx';

/** Sample sites: whole websites for made-up businesses, hung large. The field picks; the fold says why each is built as it is. */
export function Samples() {
  const { data: lib, error } = useLibrary();
  const [params, setParams] = useSearchParams();
  const field = params.get('field') ?? '';
  const fields = useMemo(() => [...new Set((lib?.samples ?? []).map(fieldOf))].sort(), [lib]);
  const shown = (lib?.samples ?? []).filter((s) => !field || fieldOf(s) === field);
  const pick = (f: string) => { const n = new URLSearchParams(params); if (f) n.set('field', f); else n.delete('field'); setParams(n, { replace: true }); };
  return (
    <div className="studio">
      <header className="page-top">
        <h1>Sample sites</h1>
        <p>Whole websites for made-up businesses, designed from the pieces on the wall. Open one and use it like the real thing; nothing you send from a form goes anywhere.</p>
      </header>
      <ErrorBox error={error} />
      {fields.length > 1 && (
        <div className="picks" role="group" aria-label="Kind of business">
          <button type="button" aria-pressed={!field} onClick={() => pick('')}>All</button>
          {fields.map((f) => <button key={f} type="button" aria-pressed={field === f} onClick={() => pick(field === f ? '' : f)}>{f}</button>)}
        </div>
      )}
      {!lib ? !error && <WallSkeleton /> : (
        <div className="shelf shelf-long">{shown.map((s, i) => <div key={s.id}><SitePrint s={s} eager={i < 2} sizes="(max-width: 760px) 94vw, 640px" /><Making s={s} lib={lib} /></div>)}</div>
      )}
    </div>
  );
}
/** The field as people say it: "legal" and "Legal services (employment law firm)" both hang under "Legal". */
const fieldOf = (s: Sample) => { const f = (s.field || s.industry.split(/[ (,]/)[0]!).replace(/-/g, ' ').replace(/^cafe$/, 'café'); return f[0]!.toUpperCase() + f.slice(1); };

function Making({ s, lib }: { s: Sample; lib: Library }) {
  const pages = s.pages?.length ?? 1;
  return (
    <details className="making">
      <summary>{pages > 1 ? `${pages} pages` : 'One page'}, {s.motion_level} motion. <span>How it is made</span></summary>
      <dl>
        <dt>Its visitors come to</dt><dd>{s.visitor_goal}</dd>
        {s.choose_when && <><dt>Pick this one when</dt><dd>{s.choose_when}</dd></>}
        {pages > 1 && <><dt>Pages</dt><dd className="links">{s.pages!.map((p) => <a key={p.file} href={p.url} target="_blank" rel="noopener">{p.title}</a>)}</dd></>}
        {s.pieces_used.length > 0 && <><dt>Pieces it uses</dt><dd className="links">{s.pieces_used.map((k) => <Link key={k} to={`/premium/${k}`}>{lib.byKey.get(k)?.title ?? k}</Link>)}</dd></>}
      </dl>
      <p><a href={s.url} target="_blank" rel="noopener">Open {splitTitle(s.title)[0]}</a></p>
    </details>
  );
}
