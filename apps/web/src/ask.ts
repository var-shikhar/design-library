/** What a visitor asked the wall for. It lives in the page address, so a search can be shared and older links keep working. */
export interface Ask { q: string; section: string; type: string; motion: string; pattern: string; site: string }

/** Section names the site used before 27 Dec 2026, when it had its own short list instead of the library's. */
const OLD_SECTIONS: Record<string, string> = { projects: 'project-list' };

export function askFrom(p: URLSearchParams): Ask {
  const s = p.get('section') ?? '';
  return { q: p.get('q') ?? '', section: OLD_SECTIONS[s] ?? s, type: p.get('type') ?? '', motion: p.get('motion') ?? '', pattern: p.get('pattern') ?? '', site: p.get('for') ?? '' };
}
export function askTo(a: Ask): URLSearchParams {
  const p = new URLSearchParams();
  for (const [k, v] of [['q', a.q], ['section', a.section], ['type', a.type], ['motion', a.motion], ['for', a.site], ['pattern', a.pattern]] as const) if (v) p.set(k, v);
  return p;
}
export const isAsking = (a: Ask) => !!(a.q || a.section || a.type || a.motion || a.pattern);

interface Filed { key: string; types?: string[]; motion?: string; guide?: { patterns?: string[] } }
/** Which pieces fit the ask. `skip` leaves one part of it out, to count what each choice of that part would give. */
export function fits(lib: { sections: { id: string; pieces: string[] }[] }, a: Ask, skip?: keyof Ask) {
  const sec = a.section && skip !== 'section' ? new Set(lib.sections.find((s) => s.id === a.section)?.pieces ?? []) : null;
  return (d: Filed) => (!sec || sec.has(d.key)) && (!a.type || skip === 'type' || !!d.types?.includes(a.type))
    && (!a.motion || skip === 'motion' || d.motion === a.motion) && (!a.pattern || skip === 'pattern' || !!d.guide?.patterns?.includes(a.pattern));
}
