/**
 * @file IndexNow: tells Bing and other IndexNow search engines which pages
 * changed since the last deploy. Used by prerender.js.
 */
import crypto from 'crypto';
import fs from 'fs';

/** Public by design; must match public/<key>.txt */
export const INDEXNOW_KEY = '84c2e602829de55dfd9258823c8483e3';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

/**
 * Written to dist/ each build: { [path]: { hash, lastmod } } for every page.
 * Older deploys wrote { [path]: hash }; readers accept both (see normalizeManifest).
 */
export const MANIFEST_FILE = 'indexnow-manifest.json';

/** IndexNow's per-request limit */
const MAX_URLS_PER_REQUEST = 10_000;

/**
 * Content between these markers in a page body is left out of pageHash, so a block
 * that changes every day (the daily forecast) doesn't make every page "changed":
 *   <!--sd:volatile-->…<!--/sd:volatile-->
 */
export const VOLATILE_START = '<!--sd:volatile-->';
export const VOLATILE_END = '<!--/sd:volatile-->';

/** `text` without any volatile blocks (an unclosed marker removes everything after it) */
export const stripVolatile = (text) => {
  let out = '';
  let rest = String(text);
  for (;;) {
    const start = rest.indexOf(VOLATILE_START);
    if (start === -1) return out + rest;
    out += rest.slice(0, start);
    const end = rest.indexOf(VOLATILE_END, start + VOLATILE_START.length);
    if (end === -1) return out;
    rest = rest.slice(end + VOLATILE_END.length);
  }
};

/**
 * Hash of a page's SEO content (title, description, static body, with volatile
 * blocks removed); not the whole HTML, whose asset names change every build
 */
export const pageHash = (title, description, body = '') =>
  crypto
    .createHash('sha1')
    .update([title, description, stripVolatile(body)].join('\n'))
    .digest('hex')
    .slice(0, 16);

/** Manifest entries as { hash, lastmod }; old-format entries (a bare hash string) get lastmod undefined */
export const normalizeManifest = (manifest) =>
  Object.fromEntries(
    Object.entries(manifest ?? {}).map(([path, entry]) => [
      path,
      typeof entry === 'string' ? { hash: entry, lastmod: undefined } : { hash: entry?.hash, lastmod: entry?.lastmod },
    ])
  );

/** Paths that are new, changed, or gone since `previous`; either manifest format */
export const changedPaths = (previous, current) => {
  const before = normalizeManifest(previous);
  const after = normalizeManifest(current);
  return [
    ...Object.keys(after).filter((p) => before[p]?.hash !== after[p].hash),
    ...Object.keys(before).filter((p) => !(p in after)),
  ];
};

/** Sitemap lastmod: the previous one if the page is unchanged and had one, else `buildDate` */
export const carryLastmod = (previousEntry, hash, buildDate) =>
  previousEntry && previousEntry.hash === hash && previousEntry.lastmod ? previousEntry.lastmod : buildDate;

/**
 * The previous deploy's manifest (normalized), {} when there is none or it can't be read.
 * Read from the live site, unless INDEXNOW_PREVIOUS_MANIFEST names a local file
 * (e.g. an earlier build's dist/indexnow-manifest.json) — for testing lastmod carry-over offline.
 */
export const fetchPreviousManifest = async (siteUrl, fetchImpl = fetch, env = process.env) => {
  try {
    if (env.INDEXNOW_PREVIOUS_MANIFEST) {
      return normalizeManifest(JSON.parse(fs.readFileSync(env.INDEXNOW_PREVIOUS_MANIFEST, 'utf-8')));
    }
    const res = await fetchImpl(`${siteUrl}/${MANIFEST_FILE}`, { signal: AbortSignal.timeout(15_000) });
    return res.ok ? normalizeManifest(await res.json()) : {};
  } catch {
    return {};
  }
};

/**
 * POSTs `urls` to IndexNow in batches. Returns one { count, status } per batch;
 * status is the HTTP code, or the error message when the request failed.
 */
export const submitUrls = async (urls, siteUrl, fetchImpl = fetch) => {
  const host = new URL(siteUrl).host;
  const results = [];
  for (let i = 0; i < urls.length; i += MAX_URLS_PER_REQUEST) {
    const urlList = urls.slice(i, i + MAX_URLS_PER_REQUEST);
    try {
      const res = await fetchImpl(INDEXNOW_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host,
          key: INDEXNOW_KEY,
          keyLocation: `${siteUrl}/${INDEXNOW_KEY}.txt`,
          urlList,
        }),
        signal: AbortSignal.timeout(30_000),
      });
      results.push({ count: urlList.length, status: res.status });
    } catch (error) {
      results.push({ count: urlList.length, status: error.message });
    }
  }
  return results;
};
