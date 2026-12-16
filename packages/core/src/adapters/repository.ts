import { spawn } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { mkdtemp, readdir, lstat, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { DilError } from '../errors.ts';
import { isBlockedAddress, validateUrl } from '../security/net.ts';
import { safeEntryName } from './zip.ts';
import { inlineAssets, orderHtmlEntries } from './upload.ts';
import type { ProvenanceInfo, SourceAdapter } from './types.ts';
import type { Ctx } from '../context.ts';

/**
 * Imports a public Git repository's static HTML pages. The repository is shallow-cloned with git's
 * own hooks, credential helpers, submodules, symlinks and LFS switched off, and only regular files are
 * read back. Nothing in it is built, installed or run: pages are rendered from their HTML and local CSS
 * with JavaScript off, exactly like a ZIP upload.
 */
export interface RepositoryInput {
  url: string;
  ref: string;
  paths: string[];
  /**
   * Only these files are downloaded (plus the root licence files), for repositories too large to read
   * whole. The clone then skips every other file's content: a partial, sparse checkout.
   */
  sparse?: string[];
}

/** Exact file paths for a sparse checkout: plain characters only, so they can never act as patterns. */
export function validateSparsePaths(paths: string[]): string[] {
  if (paths.length > 500) throw new DilError('bad_request', 'Ask for 500 files or fewer at a time', 400);
  return validateRepoPaths(paths).map((p) => {
    if (!/^[A-Za-z0-9._\/-]{1,300}$/.test(p)) throw new DilError('bad_request', `The path "${p.slice(0, 100)}" has characters a file list cannot use`, 400);
    return p;
  });
}

export const REPO_LIMITS = { timeoutMs: 60_000, maxFiles: 2_000, maxTotalBytes: 50_000_000, maxFileBytes: 10_000_000 };
const SKIP_DIRS = new Set(['.git', 'node_modules', '.svn', '.hg']);

export function validateRef(ref: string): string {
  const r = (ref || 'HEAD').trim();
  if (r === 'HEAD') return r;
  if (!/^[A-Za-z0-9._\/-]{1,200}$/.test(r) || r.startsWith('-') || r.startsWith('/') || r.endsWith('/') || r.includes('..') || r.includes('//') || r.endsWith('.lock')) {
    throw new DilError('bad_request', 'The branch or tag name is not valid', 400);
  }
  return r;
}

export function validateRepoPaths(paths: string[]): string[] {
  return paths.map((p) => {
    const n = safeEntryName(p.replace(/\/+$/, ''));
    if (n === null || n === '') throw new DilError('bad_request', `The path "${p.slice(0, 100)}" is not valid`, 400);
    return n;
  });
}

/** https only; plain http only for hosts on the private allow list (local test fixtures). */
export function validateRepoUrl(raw: string, allowPrivateHosts: string[]): URL {
  const u = validateUrl(raw, { allowPrivateHosts });
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && allowPrivateHosts.includes(host))) {
    throw new DilError('bad_request', 'Repository imports need an https address', 400);
  }
  if (u.search || u.hash) throw new DilError('bad_request', 'Give the repository address without a query or fragment', 400);
  return u;
}

/** Resolves the host once, refuses blocked addresses, and returns the address git must use (pinned, so DNS cannot change it later). */
async function pinnedAddress(u: URL, allowPrivateHosts: string[]): Promise<string> {
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true }).catch(() => {
    throw new DilError('fetch_failed', `Could not resolve ${host}`, 502);
  });
  const ok = addrs.filter((a) => allowPrivateHosts.includes(host) || !isBlockedAddress(a.address));
  if (!ok.length) throw new DilError('blocked_address', `${host} resolves to a private or reserved address`, 400);
  return ok[0].address;
}

function runGit(args: string[], env: NodeJS.ProcessEnv, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn('git', args, { env, stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    child.stderr.on('data', (c) => { if (err.length < 4000) err += c; });
    const timer = setTimeout(() => { child.kill('SIGKILL'); reject(new DilError('timeout', 'The repository took too long to download', 504)); }, timeoutMs);
    child.on('error', (e) => { clearTimeout(timer); reject(new DilError('engine_unavailable', `git could not start: ${e.message}`, 503)); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) { resolve(); return; }
      const why = err.replace(/https?:\/\/\S+/g, '<url>').replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '<address>').trim().split('\n').slice(-2).join(' ').slice(0, 300);
      // A missing repository or branch is final; anything else (a dropped connection) is worth another try.
      if (/not found|could not find remote branch|does not appear to be a git repository|\b40[34]\b/i.test(err)) reject(new DilError('repository_unavailable', `The repository or branch was not found: ${why}`, 422));
      else reject(new DilError('fetch_failed', `The repository could not be cloned: ${why}`, 502));
    });
  });
}

/** Paths git records as symlinks (mode 120000). With core.symlinks off they check out as small text files, which are skipped too. */
function symlinkPaths(dest: string, env: NodeJS.ProcessEnv): Promise<Set<string>> {
  return new Promise((resolve, reject) => {
    const child = spawn('git', ['-C', dest, '-c', 'core.hooksPath=/dev/null', 'ls-tree', '-r', '-z', 'HEAD'], { env, stdio: ['ignore', 'pipe', 'ignore'] });
    const chunks: Buffer[] = [];
    child.stdout.on('data', (c) => chunks.push(c));
    child.on('error', reject);
    child.on('close', () => {
      const out = new Set<string>();
      for (const rec of Buffer.concat(chunks).toString('utf8').split('\0')) {
        const tab = rec.indexOf('\t');
        if (tab > 0 && rec.startsWith('120000 ')) out.add(rec.slice(tab + 1));
      }
      resolve(out);
    });
  });
}

async function readTree(root: string, skip: Set<string> = new Set()): Promise<Map<string, Buffer>> {
  const out = new Map<string, Buffer>();
  let total = 0;
  const walk = async (dir: string, rel: string) => {
    for (const ent of await readdir(dir, { withFileTypes: true })) {
      if (SKIP_DIRS.has(ent.name)) continue;
      const abs = path.join(dir, ent.name);
      const r = rel ? `${rel}/${ent.name}` : ent.name;
      const st = await lstat(abs);
      if (st.isSymbolicLink() || skip.has(r)) continue;
      if (st.isDirectory()) { await walk(abs, r); continue; }
      if (!st.isFile()) continue;
      if (out.size >= REPO_LIMITS.maxFiles) throw new DilError('bad_upload', `The repository has more than ${REPO_LIMITS.maxFiles} files`, 422);
      if (st.size > REPO_LIMITS.maxFileBytes) continue;
      total += st.size;
      if (total > REPO_LIMITS.maxTotalBytes) throw new DilError('bad_upload', `The repository is larger than ${REPO_LIMITS.maxTotalBytes} bytes`, 422);
      out.set(r, await readFile(abs));
    }
  };
  await walk(root, '');
  return out;
}

const cache = new Map<string, { files: Map<string, Buffer>; at: number }>();
const CACHE_MS = 10 * 60_000;

/** Clones once per import (cached for ten minutes) and returns the repository's regular files. */
export async function loadRepository(ctx: Ctx, input: RepositoryInput): Promise<Map<string, Buffer>> {
  const allow = ctx.config.security.allowPrivateHosts;
  const u = validateRepoUrl(input.url, allow);
  const ref = validateRef(input.ref);
  const sparse = input.sparse ? validateSparsePaths(input.sparse) : null;
  const key = `${u.toString()}#${ref}${sparse ? `#${[...sparse].sort().join(',')}` : ''}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.files;

  const ip = await pinnedAddress(u, allow);
  const port = u.port || (u.protocol === 'https:' ? '443' : '80');
  const work = await mkdtemp(path.join(tmpdir(), 'dil-repo-'));
  try {
    const home = path.join(work, 'home');
    const dest = path.join(work, 'checkout');
    const host = u.hostname.replace(/^\[|\]$/g, '');
    const env: NodeJS.ProcessEnv = {
      PATH: process.env.PATH, HOME: home, GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_ASKPASS: '/bin/false', SSH_ASKPASS: '/bin/false', GIT_ALLOW_PROTOCOL: u.protocol.slice(0, -1), GIT_LFS_SKIP_SMUDGE: '1',
      HTTPS_PROXY: process.env.HTTPS_PROXY, HTTP_PROXY: process.env.HTTP_PROXY, https_proxy: process.env.https_proxy, http_proxy: process.env.http_proxy,
      NO_PROXY: [process.env.NO_PROXY, ...allow].filter(Boolean).join(','), no_proxy: [process.env.no_proxy, ...allow].filter(Boolean).join(','),
      GIT_SSL_CAINFO: process.env.GIT_SSL_CAINFO,
    };
    for (const k of Object.keys(env)) if (env[k] === undefined) delete env[k];
    const config = [
      '-c', 'protocol.allow=never', '-c', `protocol.${u.protocol.slice(0, -1)}.allow=always`, '-c', 'http.followRedirects=false',
      '-c', 'credential.helper=', '-c', 'core.symlinks=false', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false',
      '-c', 'filter.lfs.smudge=', '-c', 'filter.lfs.process=', '-c', 'filter.lfs.required=false', '-c', 'submodule.recurse=false',
      '-c', `http.curloptResolve=${isIP(host) === 6 ? `[${host}]` : host}:${port}:${ip}`,
    ];
    const started = Date.now();
    await runGit([...config,
      'clone', '--quiet', '--depth', '1', '--single-branch', '--no-tags', '--no-recurse-submodules',
      ...(sparse ? ['--filter=blob:none', '--no-checkout'] : []),
      ...(ref === 'HEAD' ? [] : ['--branch', ref]), '--', u.toString(), dest,
    ], env, REPO_LIMITS.timeoutMs);
    if (sparse) {
      // Patterns are anchored file paths; the content of each is fetched only now, in one batch.
      const patterns = [...new Set(['/LICENSE', '/LICENSE.md', '/LICENSE.txt', '/package.json', ...sparse.map((p) => `/${p}`)])];
      await runGit([...config, '-C', dest, 'sparse-checkout', 'set', '--no-cone', '--', ...patterns], env, REPO_LIMITS.timeoutMs);
      await runGit([...config, '-C', dest, 'checkout', '--quiet'], env, Math.max(5_000, REPO_LIMITS.timeoutMs - (Date.now() - started)));
    }
    const files = await readTree(dest, await symlinkPaths(dest, env));
    if (cache.size >= 3) cache.delete(cache.keys().next().value!);
    cache.set(key, { files, at: Date.now() });
    return files;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

export function clearRepositoryCache() { cache.clear(); }

const LICENCE_FILE = /^(?:licen[cs]e|copying)(?:\.(?:md|txt|rst))?$/i;

/** Detects the repository's licence from a root LICENSE file or package.json. Returns an SPDX id when it can tell. */
export function detectLicence(files: Map<string, Buffer>): { licence: string; source: string } | null {
  const pkg = files.get('package.json');
  if (pkg) {
    try {
      const l = JSON.parse(pkg.toString('utf8')).license;
      if (typeof l === 'string' && l.trim() && !/^(UNLICENSED|SEE LICENSE)/i.test(l)) return { licence: l.trim().slice(0, 100), source: 'package.json' };
    } catch { /* not JSON: ignored */ }
  }
  const name = [...files.keys()].find((k) => !k.includes('/') && LICENCE_FILE.test(k));
  if (!name) return null;
  const t = files.get(name)!.toString('utf8').slice(0, 20_000);
  const rules: [RegExp, string][] = [
    [/Permission is hereby granted, free of charge/i, 'MIT'],
    [/Apache License[\s\S]{0,40}Version 2\.0/i, 'Apache-2.0'],
    [/GNU AFFERO GENERAL PUBLIC LICENSE/i, 'AGPL-3.0'],
    [/GNU LESSER GENERAL PUBLIC LICENSE/i, 'LGPL-3.0'],
    [/GNU GENERAL PUBLIC LICENSE[\s\S]{0,60}Version 3/i, 'GPL-3.0'],
    [/GNU GENERAL PUBLIC LICENSE[\s\S]{0,60}Version 2/i, 'GPL-2.0'],
    [/Mozilla Public License[\s\S]{0,20}2\.0/i, 'MPL-2.0'],
    [/Redistribution and use in source and binary forms[\s\S]*Neither the name/i, 'BSD-3-Clause'],
    [/Redistribution and use in source and binary forms/i, 'BSD-2-Clause'],
    [/Permission to use, copy, modify, and\/or distribute this software for any purpose/i, 'ISC'],
    [/This is free and unencumbered software released into the public domain/i, 'Unlicense'],
    [/CC0 1\.0/i, 'CC0-1.0'],
    [/Attribution-ShareAlike 4\.0/i, 'CC-BY-SA-4.0'],
    [/Attribution 4\.0 International/i, 'CC-BY-4.0'],
  ];
  for (const [re, id] of rules) if (re.test(t)) return { licence: id, source: name };
  return { licence: 'see-licence-file', source: name };
}

const COPYLEFT = /^(?:A?GPL|LGPL|MPL|CC-BY-SA)/;

function htmlPages(files: Map<string, Buffer>, paths: string[]): string[] {
  const names = [...files.keys()].filter((n) => !paths.length || paths.some((p) => n === p || n.startsWith(`${p}/`)));
  return orderHtmlEntries(names);
}

export const repositoryAdapter: SourceAdapter<RepositoryInput> = {
  name: 'repository',
  canHandle(input): input is RepositoryInput {
    return !!input && typeof (input as any).url === 'string' && 'ref' in (input as any);
  },

  async validate(ctx, input) {
    const u = validateRepoUrl(input.url, ctx.config.security.allowPrivateHosts);
    const normalized = { url: u.toString(), ref: validateRef(input.ref), paths: validateRepoPaths(input.paths ?? []) };
    return { normalized, url: normalized.url, title: u.pathname.split('/').filter(Boolean).pop()?.replace(/\.git$/, '') };
  },

  async inspect(ctx, input, options) {
    const files = await loadRepository(ctx, input);
    const pages = htmlPages(files, input.paths);
    if (!pages.length) {
      throw new DilError('bad_upload', input.paths.length
        ? 'No HTML pages were found under the given paths. Only static HTML can be imported; nothing is built or run.'
        : 'The repository has no static HTML pages. Only static HTML can be imported; nothing is built or run.', 422);
    }
    const found = detectLicence(files);
    const notes = [`Cloned ${input.ref === 'HEAD' ? 'the default branch' : `"${input.ref}"`} (depth 1): ${files.size} files, ${pages.length} HTML pages`];
    const provenance: Partial<ProvenanceInfo> = {};
    if (found) {
      notes.push(`Licence detected from ${found.source}: ${found.licence}`);
      if (options.rights.permission_status === 'unknown' && found.licence !== 'see-licence-file') {
        provenance.licence = found.licence;
        provenance.permission_status = 'public_licence';
        provenance.restrictions = [...options.rights.restrictions,
          ...(COPYLEFT.test(found.licence) ? [`${found.licence} is a copyleft licence: reused code must keep the same licence.`] : []),
          `Keep the ${found.licence} licence notice and attribution with any reused code.`];
      }
    } else {
      notes.push('No licence was found, so the code is treated as all rights reserved: only visual references are kept.');
    }
    const title = cheerio.load(files.get(pages[0])!.toString('utf8'))('title').first().text().trim() || undefined;
    return { title, finalUrl: input.url, robots: { checked: false, allowed: true, detail: 'Not applicable to repository imports' }, notes, provenance };
  },

  async identifyPages(ctx, input, options) {
    const files = await loadRepository(ctx, input);
    return htmlPages(files, input.paths).slice(0, options.maxPages).map((name) => {
      const { html, missing } = inlineAssets(files.get(name)!.toString('utf8'), name, files);
      return { html, title: name, sourcePath: name, missingAssets: missing };
    });
  },

  async capture(_ctx, target, inspector, options) {
    return inspector.inspect({ html: target.html!, viewports: options.viewports });
  },

  async extract(ctx, target, input) {
    // Called only when the licence or the owner allows reuse: keeps the page's own HTML and its local stylesheets.
    if (!target.sourcePath) return {};
    const files = await loadRepository(ctx, input);
    const out: Record<string, Buffer> = {};
    const html = files.get(target.sourcePath);
    if (!html) return out;
    out[target.sourcePath] = html;
    const $ = cheerio.load(html.toString('utf8'));
    $('link[rel~="stylesheet"][href]').each((_i, el) => {
      const href = ($(el).attr('href') ?? '').split(/[?#]/)[0];
      if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) return;
      const p = path.posix.normalize(href.startsWith('/') ? href.slice(1) : path.posix.join(path.posix.dirname(target.sourcePath!), href));
      if (!p.startsWith('..') && files.has(p)) out[p] = files.get(p)!;
    });
    return out;
  },

  getProvenance(input, options) {
    return {
      source_url: input.url,
      import_method: 'repository',
      capture_date: new Date().toISOString(),
      licence: options.rights.licence,
      permission_status: options.is_sample ? 'sample' : options.rights.permission_status,
      original_author: options.rights.original_author,
      attribution: options.rights.attribution ?? `Repository ${input.url}${input.ref && input.ref !== 'HEAD' ? ` at ${input.ref}` : ''}`,
      restrictions: options.rights.restrictions,
    };
  },

  getLimitations() {
    return [
      'Public repositories only: no credentials are used or stored.',
      'Static HTML and local CSS only. Nothing is built, installed or run, and JavaScript stays off.',
      'Shallow clone of one branch or tag; submodules, Git LFS files and symlinks are skipped.',
    ];
  },
};
