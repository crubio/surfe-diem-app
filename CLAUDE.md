# surfe-diem-app

React 18 + Vite + TypeScript front end for surfe-diem.com, a free surf report and forecast site. It is hosted on Render as a static site. Data comes from the API in `crubio/surfe-diem-api` (`https://api.surfe-diem.com`).

## Commands
- `yarn dev`: dev server. `DEV_API_PROXY=https://api.surfe-diem.com yarn dev` runs it against production (see README).
- `npm test`: Vitest. `npx vitest run src/config` runs only the SEO and build-script tests.
- `npm run lint`: ESLint on ts/tsx with zero warnings allowed. It doesn't cover the plain-JS build scripts.
- `npx tsc --noEmit -p .`: typecheck.
- `npm run build`: `vite build && node prerender.js`, the same as Render's build. Set `VITE_API_BASE_URL=https://api.surfe-diem.com/`, the production value. Without it, the built app calls relative URLs and every page breaks in `vite preview`. The build needs the live API: prerender fetches `/spots/geojson` and `/locations/geojson`.
- `npx vite preview --port 4173`: serve `dist/` after a build.

## Setup gotchas
- **Render installs with yarn** (`yarn.lock`). `npm ci` or `npm i` rewrites `yarn.lock`, so run `git checkout yarn.lock` before committing unless a dependency really changed.
- On Linux, Vitest can fail with `Cannot find module @rollup/rollup-linux-x64-gnu`, a known npm bug with optional dependencies. Fix it without touching the lockfiles: `npm i --no-save @rollup/rollup-linux-x64-gnu@<version of node_modules/vitest/node_modules/rollup>`.

## SEO architecture
Search traffic depends on this. Keep the static HTML and the client in step.
- **`src/config/seo-meta.js` is the single source** for titles, descriptions, canonical URLs, buoy names (`buoyPlace`), "nearby" lists, noindex rules (`isIndexableBuoy`) and JSON-LD builders (`spotPlaceJsonLd`, `buoyPlaceJsonLd`, `breadcrumbJsonLd`, `homeJsonLd`). It is plain JS so Node can import it at build time, with types in `seo-meta.d.ts`. Change a title or JSON-LD here, never in a component.
- **`prerender.js`** writes `dist/<path>/index.html` for every static page, spot (`/spot/{slug}`) and buoy (`/location/{id}`). Head tags and JSON-LD carry `data-rh="true"` so react-helmet-async replaces them on the client instead of adding duplicates. It also writes `sitemap.xml`, redirect pages for old `/spot/{id}` URLs and `/home`, and `indexnow-manifest.json`.
- **`prerender-content.js`** builds the static `#root` body for each page. Each section mirrors a section of the React page, and React's `createRoot` replaces it on load.
- **Client side:** `components/common/seo.tsx` (`SEO`, with a `noindex` prop) and `components/common/structured-data.tsx` render the same tags from the same helpers.
- **Rules:**
  - **Titles:** ` | Surfe Diem` is appended only when the title stays within 60 characters (`TITLE_MAX`).
  - **Noindex for weak buoys:** a buoy with no surf spot within 100 mi gets `noindex,follow` and is left out of the sitemap. The client applies the same rule from `find_closest`, which answers **404 when no spot is in range**. Never noindex because of an API error.
  - **Outage fallback:** `utils/static-content.ts` saves the prerendered HTML before React mounts. When the spot or buoy fetch fails, `StaticFallback` shows that HTML with a banner, and only on the URL the page first loaded on.
- **Sitemap `lastmod`:** spot and buoy pages keep their previous `lastmod` until their content hash changes.
  - The manifest is `{ [path]: { hash, lastmod } }`. The hash covers the title, the description, the body and the noindex flag.
  - Wrap anything that changes every build (such as a daily forecast) in `<!--sd:volatile-->…<!--/sd:volatile-->` so it stays out of the hash.
  - Static pages use the hand-kept `STATIC_LASTMOD` in `prerender.js`: bump a date only when that page's content changes.
  - To test carry-over offline, set `INDEXNOW_PREVIOUS_MANIFEST=<earlier dist manifest>`.
- **IndexNow:** pings only run when `INDEXNOW_ENABLED=true`, which is set on the production build only.

## Docs
- `docs/seo-project.md`: background on the prerender approach. Its code samples are outdated; the files above are the source of truth.
- `docs/surf-condition-criteria.md`, `data-flow-and-component-hierarchy.md`, `home-page-variations.md`.
