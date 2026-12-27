import { useState } from 'react';

/** Copy text fetched from a URL. Hands the clipboard a pending blob where it can, so Safari keeps the click's permission. */
async function copyFrom(url: string) {
  const load = fetch(url).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': load.then((t) => new Blob([t], { type: 'text/plain' })) })]); return; } catch { /* fall back below */ }
  }
  await navigator.clipboard.writeText(await load);
}
export function CopyButton({ from, children, title, primary }: { from: string; children: string; title?: string; primary?: boolean }) {
  const [state, setState] = useState<'' | 'done' | 'failed'>('');
  const go = async () => { try { await copyFrom(from); setState('done'); } catch { setState('failed'); } setTimeout(() => setState(''), 2200); };
  return <button type="button" className={primary ? undefined : 'secondary'} title={title} onClick={go}><span aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy' : children}</span></button>;
}
