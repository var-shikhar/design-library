import { DilError } from '../errors.ts';
import type { SourceAdapter } from './types.ts';
import { urlAdapter } from './url.ts';
import { uploadAdapter } from './upload.ts';
import { bulkAdapter, sitemapAdapter, apiAdapter } from './lists.ts';
import { repositoryAdapter } from './repository.ts';

export const IMPORT_METHODS = ['url', 'bulk', 'sitemap', 'upload', 'repository', 'api'] as const;
export type ImportMethod = (typeof IMPORT_METHODS)[number];

const ADAPTERS: Record<ImportMethod, SourceAdapter> = {
  url: urlAdapter, bulk: bulkAdapter, sitemap: sitemapAdapter, upload: uploadAdapter, repository: repositoryAdapter, api: apiAdapter,
};

export function adapterFor(method: string): SourceAdapter {
  const a = ADAPTERS[method as ImportMethod];
  if (!a) throw new DilError('bad_request', `Unknown import method: ${method}`);
  return a;
}

export function describeAdapters() {
  return IMPORT_METHODS.map((m) => ({ method: m, limitations: ADAPTERS[m].getLimitations({ limit: 20, filename: '' } as any, { maxPages: 5, engine: 'auto' } as any) }));
}
