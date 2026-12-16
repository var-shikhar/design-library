/**
 * Lays out a piece of HTML one tag to a line with indentation, for reading. It only changes the
 * whitespace between tags; the text of pre, textarea, script and style elements is kept as it is.
 * It is for display: copying keeps the stored code exactly.
 */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['pre', 'textarea', 'script', 'style']);

type Tok = { kind: 'open' | 'close' | 'void' | 'text' | 'other'; text: string; name?: string };

function tokens(src: string): Tok[] {
  const out: Tok[] = [];
  const re = /<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][\w:-]*(?:\s+(?:[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)|\s*\/)*\s*>|[^<]+|</g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const t = m[0];
    if (t.startsWith('<!')) { out.push({ kind: 'other', text: t }); continue; }
    const close = /^<\/([a-zA-Z][\w:-]*)/.exec(t);
    if (close) { out.push({ kind: 'close', text: t, name: close[1]!.toLowerCase() }); continue; }
    const open = /^<([a-zA-Z][\w:-]*)/.exec(t);
    if (open) {
      const name = open[1]!.toLowerCase();
      if (RAW.has(name)) {
        // Keep the element's own text untouched, up to its closing tag.
        const end = src.toLowerCase().indexOf(`</${name}`, re.lastIndex);
        const stop = end < 0 ? src.length : src.indexOf('>', end) + 1 || src.length;
        out.push({ kind: 'other', text: t + src.slice(re.lastIndex, stop) });
        re.lastIndex = stop;
        continue;
      }
      out.push({ kind: VOID.has(name) || t.endsWith('/>') ? 'void' : 'open', text: t, name });
      continue;
    }
    const text = t.replace(/\s+/g, ' ').trim();
    if (text) out.push({ kind: 'text', text });
  }
  return out;
}

export function formatHtml(src: string, indent = '  '): string {
  const toks = tokens(src);
  const lines: string[] = [];
  let depth = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]!;
    const pad = indent.repeat(depth);
    if (t.kind === 'open') {
      // An element that holds only text (or nothing) stays on one line.
      const next = toks[i + 1];
      const after = toks[i + 2];
      if (next?.kind === 'close' && next.name === t.name) { lines.push(pad + t.text + next.text); i += 1; continue; }
      if (next?.kind === 'text' && after?.kind === 'close' && after.name === t.name && next.text.length <= 80) {
        lines.push(pad + t.text + next.text + after.text); i += 2; continue;
      }
      lines.push(pad + t.text);
      depth++;
      continue;
    }
    if (t.kind === 'close') { depth = Math.max(0, depth - 1); lines.push(indent.repeat(depth) + t.text); continue; }
    lines.push(pad + t.text);
  }
  return lines.join('\n');
}
