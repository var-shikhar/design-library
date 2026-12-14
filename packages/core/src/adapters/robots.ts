/** A small robots.txt reader: groups by user-agent, longest matching rule wins, Allow beats Disallow on ties. */
export const USER_AGENT_TOKEN = 'designintelligencelibrary';

interface Rule { allow: boolean; path: string }

export function parseRobots(text: string): Map<string, Rule[]> {
  const groups = new Map<string, Rule[]>();
  let agents: string[] = [];
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === 'user-agent') {
      if (!lastWasAgent) agents = [];
      agents.push(value.toLowerCase());
      for (const a of agents) if (!groups.has(a)) groups.set(a, []);
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (key === 'allow' || key === 'disallow') {
      if (key === 'disallow' && value === '') continue; // empty Disallow allows everything
      for (const a of agents) groups.get(a)!.push({ allow: key === 'allow', path: value });
    }
  }
  return groups;
}

function matches(rulePath: string, path: string): boolean {
  const anchored = rulePath.endsWith('$');
  const pattern = '^' + rulePath.replace(/\$$/, '').split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (anchored ? '$' : '');
  return new RegExp(pattern).test(path);
}

export function robotsAllows(text: string, pathWithQuery: string, agent = USER_AGENT_TOKEN): boolean {
  const groups = parseRobots(text);
  const rules = [...groups.entries()].find(([a]) => a !== '*' && agent.includes(a))?.[1] ?? groups.get('*') ?? [];
  let best: Rule | undefined;
  for (const r of rules) {
    if (!matches(r.path, pathWithQuery)) continue;
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow)) best = r;
  }
  return best ? best.allow : true;
}
