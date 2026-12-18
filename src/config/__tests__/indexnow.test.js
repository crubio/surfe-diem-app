import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, it, expect, vi } from 'vitest';
import {
  INDEXNOW_KEY,
  INDEXNOW_ENDPOINT,
  pageHash,
  stripVolatile,
  normalizeManifest,
  carryLastmod,
  changedPaths,
  fetchPreviousManifest,
  submitUrls,
} from '../../../indexnow.js';

describe('IndexNow change detection', () => {
  it('hashes the same content the same way', () => {
    expect(pageHash('Title', 'Desc', '<main>x</main>')).toBe(pageHash('Title', 'Desc', '<main>x</main>'));
    expect(pageHash('Title', 'Desc', '<main>x</main>')).not.toBe(pageHash('Title', 'Desc', '<main>y</main>'));
  });

  it('lists new, changed and removed paths, not unchanged ones', () => {
    const previous = { 'spot/a': '1', 'spot/b': '2', 'spot/gone': '3' };
    const current = { 'spot/a': '1', 'spot/b': '9', 'spot/new': '4' };
    expect(changedPaths(previous, current).sort()).toEqual(['spot/b', 'spot/gone', 'spot/new']);
    expect(changedPaths({}, current).sort()).toEqual(['spot/a', 'spot/b', 'spot/new']);
  });

  it('compares hashes in the new { hash, lastmod } format, and across old and new', () => {
    const previous = { 'spot/a': { hash: '1', lastmod: '2026-01-01' }, 'spot/b': { hash: '2', lastmod: '2026-01-01' }, 'spot/gone': { hash: '3' } };
    const current = { 'spot/a': { hash: '1', lastmod: '2026-12-18' }, 'spot/b': { hash: '9', lastmod: '2026-12-18' }, 'spot/new': { hash: '4' } };
    expect(changedPaths(previous, current).sort()).toEqual(['spot/b', 'spot/gone', 'spot/new']);
    // old-format previous (bare hashes) against a new-format current
    expect(changedPaths({ 'spot/a': '1', 'spot/b': '2' }, current).sort()).toEqual(['spot/b', 'spot/new']);
  });
});

describe('volatile blocks', () => {
  it('strips content between the markers', () => {
    expect(stripVolatile('a<!--sd:volatile-->x<!--/sd:volatile-->b<!--sd:volatile-->y<!--/sd:volatile-->c')).toBe('abc');
    expect(stripVolatile('no markers')).toBe('no markers');
    expect(stripVolatile('keep<!--sd:volatile-->unclosed')).toBe('keep');
  });

  it('does not let a changed volatile block change the hash, but does for other content', () => {
    const body = (v, rest = 'static') => `<p>${rest}</p><!--sd:volatile-->${v}<!--/sd:volatile-->`;
    expect(pageHash('T', 'D', body('monday'))).toBe(pageHash('T', 'D', body('tuesday')));
    expect(pageHash('T', 'D', body('monday'))).not.toBe(pageHash('T', 'D', body('monday', 'changed')));
  });
});

describe('manifest formats and lastmod', () => {
  it('normalizes old-format entries to { hash, lastmod: undefined }', () => {
    expect(normalizeManifest({ a: 'h1', b: { hash: 'h2', lastmod: '2026-02-02' } })).toEqual({
      a: { hash: 'h1', lastmod: undefined },
      b: { hash: 'h2', lastmod: '2026-02-02' },
    });
  });

  it('carries the previous lastmod over only when the hash is unchanged and one exists', () => {
    const prev = { hash: 'h', lastmod: '2026-01-01' };
    expect(carryLastmod(prev, 'h', '2026-12-18')).toBe('2026-01-01');
    expect(carryLastmod(prev, 'other', '2026-12-18')).toBe('2026-12-18');
    expect(carryLastmod({ hash: 'h', lastmod: undefined }, 'h', '2026-12-18')).toBe('2026-12-18');
    expect(carryLastmod(undefined, 'h', '2026-12-18')).toBe('2026-12-18');
  });
});

describe('fetchPreviousManifest', () => {
  it('returns the live manifest, normalizing the old format', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ 'spot/a': '1' }) });
    expect(await fetchPreviousManifest('https://surfe-diem.com', fetchImpl, {})).toEqual({ 'spot/a': { hash: '1', lastmod: undefined } });
    expect(fetchImpl.mock.calls[0][0]).toBe('https://surfe-diem.com/indexnow-manifest.json');
  });

  it('reads INDEXNOW_PREVIOUS_MANIFEST from disk instead of the network', async () => {
    const file = path.join(os.tmpdir(), `indexnow-prev-${process.pid}.json`);
    fs.writeFileSync(file, JSON.stringify({ 'spot/a': { hash: '1', lastmod: '2026-01-01' } }));
    const fetchImpl = vi.fn();
    const result = await fetchPreviousManifest('https://surfe-diem.com', fetchImpl, { INDEXNOW_PREVIOUS_MANIFEST: file });
    fs.unlinkSync(file);
    expect(result).toEqual({ 'spot/a': { hash: '1', lastmod: '2026-01-01' } });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(await fetchPreviousManifest('https://surfe-diem.com', fetchImpl, { INDEXNOW_PREVIOUS_MANIFEST: '/nope.json' })).toEqual({});
  });

  it('returns {} when there is none (first deploy) or the request fails', async () => {
    expect(await fetchPreviousManifest('https://surfe-diem.com', vi.fn().mockResolvedValue({ ok: false }), {})).toEqual({});
    expect(await fetchPreviousManifest('https://surfe-diem.com', vi.fn().mockRejectedValue(new Error('down')), {})).toEqual({});
  });
});

describe('submitUrls', () => {
  it('posts the key, key location and URLs for the host', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ status: 202 });
    const results = await submitUrls(['https://surfe-diem.com/spot/a'], 'https://surfe-diem.com', fetchImpl);

    expect(results).toEqual([{ count: 1, status: 202 }]);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(INDEXNOW_ENDPOINT);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      host: 'surfe-diem.com',
      key: INDEXNOW_KEY,
      keyLocation: `https://surfe-diem.com/${INDEXNOW_KEY}.txt`,
      urlList: ['https://surfe-diem.com/spot/a'],
    });
  });

  it('splits more than 10,000 URLs into batches', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ status: 200 });
    const urls = Array.from({ length: 10_001 }, (_, i) => `https://surfe-diem.com/spot/${i}`);
    const results = await submitUrls(urls, 'https://surfe-diem.com', fetchImpl);
    expect(results.map((r) => r.count)).toEqual([10_000, 1]);
  });

  it('reports a failed request instead of throwing', async () => {
    const results = await submitUrls(['https://surfe-diem.com/'], 'https://surfe-diem.com', vi.fn().mockRejectedValue(new Error('timeout')));
    expect(results).toEqual([{ count: 1, status: 'timeout' }]);
  });
});
