import { inflateRawSync } from 'node:zlib';
import { DilError } from '../errors.ts';

/**
 * Reads a ZIP archive in memory (stored and deflate entries only). Uploaded archives are untrusted:
 * entry names are checked for traversal, and counts and sizes are capped to stop zip bombs.
 */
export interface ZipLimits { maxEntries: number; maxTotalBytes: number; maxEntryBytes: number }
export const DEFAULT_ZIP_LIMITS: ZipLimits = { maxEntries: 500, maxTotalBytes: 50_000_000, maxEntryBytes: 10_000_000 };

export function safeEntryName(name: string): string | null {
  const n = name.replace(/\\/g, '/');
  if (n.startsWith('/') || /^[a-zA-Z]:/.test(n)) return null;
  const parts = n.split('/').filter((p) => p !== '' && p !== '.');
  if (parts.some((p) => p === '..')) return null;
  if (parts.some((p) => p.startsWith('__MACOSX') || p === '.DS_Store')) return null;
  return parts.join('/');
}

export function readZip(buf: Buffer, limits: ZipLimits = DEFAULT_ZIP_LIMITS): Map<string, Buffer> {
  // Find the end-of-central-directory record (signature 0x06054b50) near the end.
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new DilError('bad_upload', 'The file is not a ZIP archive');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  if (count > limits.maxEntries) throw new DilError('bad_upload', `The archive has ${count} entries; the limit is ${limits.maxEntries}`);
  const out = new Map<string, Buffer>();
  let total = 0;
  for (let i = 0; i < count; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new DilError('bad_upload', 'The archive directory is damaged');
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const size = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const rawName = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8');
    p += 46 + nameLen + extraLen + commentLen;
    if (rawName.endsWith('/')) continue;
    const name = safeEntryName(rawName);
    if (!name) throw new DilError('bad_upload', `Unsafe path in archive: ${rawName.slice(0, 120)}`);
    if (size > limits.maxEntryBytes) throw new DilError('bad_upload', `${name} is larger than ${limits.maxEntryBytes} bytes`);
    total += size;
    if (total > limits.maxTotalBytes) throw new DilError('bad_upload', 'The archive expands beyond the size limit');
    if (buf.readUInt32LE(local) !== 0x04034b50) throw new DilError('bad_upload', 'The archive entry header is damaged');
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + compSize);
    let content: Buffer;
    if (method === 0) content = Buffer.from(data);
    else if (method === 8) content = inflateRawSync(data, { maxOutputLength: limits.maxEntryBytes });
    else throw new DilError('bad_upload', `${name} uses an unsupported compression method`);
    if (content.length !== size) throw new DilError('bad_upload', `${name} has the wrong size after decompression`);
    out.set(name, content);
  }
  return out;
}
