import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  STATIC_PAGES,
  spotMeta,
  buoyMeta,
  regionMeta,
  groupRegions,
  buoyRegions,
  isIndexableRegion,
  regionBreadcrumbs,
  spotPath,
  canonicalUrl,
  isIndexableBuoy,
  spotPlaceJsonLd,
  spotBreadcrumbs,
  buoyPlaceJsonLd,
  buoyBreadcrumbs,
  breadcrumbJsonLd,
  homeJsonLd,
  SITE_URL as BASE_URL,
} from './src/config/seo-meta.js';
import { escapeHtml, regionBody, buoysIndexBody, spotBody, buoyBody, spotsIndexBody, homeBody, aboutBody, mapBody } from './prerender-content.js';
import { MANIFEST_FILE, pageHash, changedPaths, carryLastmod, fetchPreviousManifest, submitUrls } from './indexnow.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const TEMPLATE_PATH = path.join(DIST_DIR, 'index.html');
const API_BASE_URL = process.env.API_BASE_URL || 'https://api.surfe-diem.com/api/v1';
/** Set to "true" on the production build only; other builds never ping IndexNow */
const INDEXNOW_ENABLED = process.env.INDEXNOW_ENABLED === 'true';

/** Sitemap lastmod for spot and buoy pages, which are regenerated every deploy */
const BUILD_DATE = new Date().toISOString().split('T')[0];

/** Sitemap lastmod per static page; update a date only when that page's content changes */
const STATIC_LASTMOD = {
  home: '2026-12-18',
  about: '2026-12-18',
  map: '2026-12-18',
  spots: '2026-10-10',
  buoys: '2026-12-19',
};

/**
 * Head tags for one page. data-rh marks them as react-helmet-async's, so the
 * client replaces them instead of adding duplicates.
 */
const seoTags = (route) => {
  const url = escapeHtml(canonicalUrl(route.path));
  const title = escapeHtml(route.title);
  const desc = escapeHtml(route.description);
  return `
    <meta charset="UTF-8" />
    <title>${title}</title>
    <meta name="description" content="${desc}" data-rh="true">
    <link rel="canonical" href="${url}" data-rh="true">
    <meta property="og:site_name" content="${SITE_NAME}" data-rh="true">
    <meta property="og:type" content="website" data-rh="true">
    <meta property="og:title" content="${title}" data-rh="true">
    <meta property="og:description" content="${desc}" data-rh="true">
    <meta property="og:url" content="${url}" data-rh="true">
    <meta property="og:image" content="${DEFAULT_OG_IMAGE}" data-rh="true">
    <meta name="twitter:card" content="summary_large_image" data-rh="true">
    <meta name="twitter:title" content="${title}" data-rh="true">
    <meta name="twitter:description" content="${desc}" data-rh="true">
    <meta name="twitter:image" content="${DEFAULT_OG_IMAGE}" data-rh="true">${
      route.noindex ? '\n    <meta name="robots" content="noindex,follow" data-rh="true">' : ''
    }`;
};

/** One JSON-LD script per object in route.jsonLd; `<` is escaped so the JSON can't close the script tag */
const seoJsonLd = (route) =>
  (route.jsonLd ?? [])
    .map(
      (data) =>
        `\n    <script type="application/ld+json" data-rh="true">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
    )
    .join('');

/** Page that sends an old URL to `target`: instant meta refresh plus a canonical link */
const redirectPage = (target) => {
  const url = escapeHtml(canonicalUrl(target));
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Redirecting… | ${SITE_NAME}</title>
    <link rel="canonical" href="${url}">
    <meta http-equiv="refresh" content="0; url=${url}">
  </head>
  <body>
    <a href="${url}">${url}</a>
  </body>
</html>
`;
};

const writePage = (routePath, html) => {
  const targetDir = routePath ? path.join(DIST_DIR, routePath) : DIST_DIR;
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html);
};

/** Submits pages changed since the live deploy. Never fails the build: problems are logged. */
async function notifyIndexNow(previous, manifest) {
  const urls = changedPaths(previous, manifest).map(canonicalUrl);
  if (urls.length === 0) {
    console.log('IndexNow: no changed pages');
    return;
  }
  const results = await submitUrls(urls, BASE_URL);
  for (const { count, status } of results) {
    // 200/202 accepted; 4xx means the key file or URL list was rejected
    const ok = status === 200 || status === 202;
    (ok ? console.log : console.warn)(`IndexNow: ${count} URLs → ${status}`);
  }
}

/**
 * Optional data for page text. Never fails the build: on a network error or
 * non-OK status it warns and returns null.
 */
async function fetchOptional(route) {
  try {
    const res = await fetch(`${API_BASE_URL}${route}`);
    if (!res.ok) {
      console.warn(`Warning: ${route} returned ${res.status}; continuing without it`);
      return null;
    }
    return await res.json();
  } catch (error) {
    console.warn(`Warning: ${route} failed (${error.message}); continuing without it`);
    return null;
  }
}

async function run() {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    console.error('Build template index.html missing! Run vite build first.');
    process.exit(1);
  }

  const rawTemplate = fs.readFileSync(TEMPLATE_PATH, 'utf-8');

  // Strip the template's own charset and SEO tags; seoTags() puts them back, charset first
  const template = rawTemplate
    .replace(/<meta\s+charset=[^>]*>/i, '')
    .replace(/<title>.*?<\/title>/s, '')
    .replace(/<meta\s+name="(description|keywords|robots)"[^>]*>/gi, '')
    .replace(/<meta\s+(property|name)="(og|twitter):[^"]*"[^>]*>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>/gi, '');

  try {
    console.log('Fetching spots and buoys from API...');
    const [spotsGeo, buoysGeo, forecastBody, climatologyBody] = await Promise.all([
      fetch(`${API_BASE_URL}/spots/geojson`).then(res => res.json()),
      fetch(`${API_BASE_URL}/locations/geojson`).then(res => res.json()),
      fetchOptional('/spots/forecast-summaries'),
      fetchOptional('/locations/climatology'),
    ]);
    const forecasts = forecastBody?.spots ?? null;
    const climatology = climatologyBody?.buoys ?? null;
    console.log(`Forecast summaries: ${forecasts ? `${Object.keys(forecasts).length} spots` : 'unavailable, skipping forecast sections'}`);
    console.log(`Climatology: ${climatology ? `${Object.keys(climatology).length} buoys` : 'unavailable, skipping season sections'}`);
    const spotExtras = { forecasts, forecastsGeneratedAt: forecastBody?.generated_at, climatology };

    // Spot titles and text need the API's `forecast` coverage field
    if (!spotsGeo.features?.length || !('forecast' in spotsGeo.features[0].properties)) {
      throw new Error('/spots/geojson has no `forecast` property; deploy the API first');
    }
    const spots = spotsGeo.features.map(({ geometry, properties }) => ({
      ...properties,
      longitude: Number(geometry.coordinates[0]),
      latitude: Number(geometry.coordinates[1]),
    }));
    const buoys = buoysGeo.features.map(({ geometry, properties }) => ({
      ...properties,
      location_id: properties.id,
      longitude: Number(geometry.coordinates[0]),
      latitude: Number(geometry.coordinates[1]),
    }));

    // Buoys with no surf spot within range are thin pages: prerendered, but noindexed and left out of the sitemap
    const noindexBuoys = new Set(buoys.filter(buoy => !isIndexableBuoy(buoy, spots)).map(buoy => buoy.location_id));
    console.log(`Noindexing ${noindexBuoys.size} of ${buoys.length} buoys with no surf spot within range`);
    const regions = groupRegions(spots);
    const assignments = buoyRegions(buoys.filter(b => !noindexBuoys.has(b.location_id)), spots);
    const regionExtras = { regions, buoys, assignments, climatology, forecasts, now: new Date() };

    const staticBodies = {
      home: () => homeBody(spots),
      about: aboutBody,
      map: mapBody,
      spots: () => spotsIndexBody(spots),
      buoys: () => buoysIndexBody({ regions, buoys, assignments }),
    };
    const staticJsonLd = { home: homeJsonLd() };
    const noindexRegions = regions.filter(region => !isIndexableRegion(region));
    console.log(`Region pages: ${regions.length} written, ${noindexRegions.length} noindexed (fewer than 3 spots)`);
    const allRoutes = [
      ...Object.entries(STATIC_PAGES).map(([key, page]) => ({
        ...page,
        lastmod: STATIC_LASTMOD[key],
        body: staticBodies[key],
        jsonLd: staticJsonLd[key],
      })),
      ...spots.map(spot => ({
        ...spotMeta(spot),
        dynamicLastmod: true,
        body: () => spotBody(spot, spots, buoys, spotExtras),
        jsonLd: [spotPlaceJsonLd(spot), breadcrumbJsonLd(spotBreadcrumbs(spot))],
      })),
      ...regions.map(region => ({
        ...regionMeta(region),
        dynamicLastmod: true,
        noindex: !isIndexableRegion(region),
        body: () => regionBody(region, regionExtras),
        jsonLd: [breadcrumbJsonLd(regionBreadcrumbs(region))],
      })),
      ...buoys.map(buoy => ({
        ...buoyMeta(buoy),
        dynamicLastmod: true,
        noindex: noindexBuoys.has(buoy.location_id),
        body: () => buoyBody(buoy, spots, { climatology }),
        jsonLd: [buoyPlaceJsonLd(buoy), breadcrumbJsonLd(buoyBreadcrumbs(buoy))],
      })),
    ];
    // One route per path; duplicate spot rows can share a slug
    const seen = new Set();
    const routes = allRoutes.filter(route => !seen.has(route.path) && seen.add(route.path));
    if (routes.length < allRoutes.length) {
      console.warn(`Skipped ${allRoutes.length - routes.length} duplicate route path(s)`);
    }

    console.log(`Compiling HTML shells for ${routes.length} routes...`);
    // Previous deploy's manifest: lets unchanged pages keep their sitemap lastmod
    const previous = await fetchPreviousManifest(BASE_URL);
    const manifest = {};
    for (const route of routes) {
      const body = route.body ? route.body() : '';
      // The noindex flag is part of the hash, so a page that flips to or from noindex counts as changed
      const hash = pageHash(route.title, route.description, route.noindex ? `${body}\n<!--noindex-->` : body);
      // Spot and buoy pages are regenerated every deploy, so only a content change moves lastmod
      const lastmod = route.dynamicLastmod ? carryLastmod(previous[route.path], hash, BUILD_DATE) : route.lastmod;
      manifest[route.path] = { hash, lastmod };
      route.lastmod = lastmod;
      writePage(
        route.path,
        template
          .replace('<head>', `<head>${seoTags(route)}${seoJsonLd(route)}`)
          .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
      );
    }

    const redirects = [
      { from: 'home', to: '' },
      ...spots
        .filter(spot => spot.slug && spot.slug !== String(spot.id))
        .map(spot => ({ from: `spot/${spot.id}`, to: spotPath(spot) })),
    ];
    // Never replace a real page with a redirect (an all-digit slug can equal another spot's id)
    const routePaths = new Set(routes.map(route => route.path));
    for (const { from, to } of redirects) {
      if (routePaths.has(from)) {
        console.warn(`Skipped redirect /${from} → /${to}: a page already lives there`);
        continue;
      }
      writePage(from, redirectPage(to));
    }

    console.log('Assembling sitemap...');
    const sitemapEntries = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...routes.filter(route => !route.noindex).map(route =>
        `  <url>\n    <loc>${escapeHtml(canonicalUrl(route.path))}</loc>\n    <lastmod>${route.lastmod}</lastmod>\n  </url>`
      ),
      '</urlset>'
    ].join('\n');

    fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapEntries);
    fs.writeFileSync(path.join(DIST_DIR, MANIFEST_FILE), JSON.stringify(manifest));

    const sitemapCount = routes.filter(route => !route.noindex).length;
    console.log(`SEO compilation complete. ${routes.length} routes pre-rendered, ${sitemapCount} in sitemap (${routes.length - sitemapCount} noindexed), ${redirects.length} redirects.`);

    if (INDEXNOW_ENABLED) {
      await notifyIndexNow(previous, manifest);
    }
  } catch (error) {
    console.error('Prerender failed:', error);
    process.exit(1);
  }
}

run();
