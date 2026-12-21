# surfe-diem-app

React 18 + Vite + TypeScript front end for surfe-diem.com, a free surf report and forecast site. It is hosted on Render as a static site. Data comes from the API in `crubio/surfe-diem-api` (`https://api.surfe-diem.com`).

## Commands
- `npm ci`: install. The project uses npm and `package-lock.json` only; don't add a `yarn.lock`.
- `npm run dev`: dev server. `DEV_API_PROXY=https://api.surfe-diem.com npm run dev` runs it against production (see README).
- `npm test`: Vitest. `npx vitest run src/config` runs only the SEO and build-script tests.
- `npm run lint`: ESLint on ts/tsx with zero warnings allowed. It doesn't cover the plain-JS build scripts.
- `npx tsc --noEmit -p .`: typecheck.
- `npm run build`: `vite build && node prerender.js`. Render runs `npm ci && npm run build`. Set `VITE_API_BASE_URL=https://api.surfe-diem.com/`, the production value. Without it, the built app calls relative URLs and every page breaks in `vite preview`. The build needs the live API: prerender fetches `/spots/geojson` and `/locations/geojson`.
- `npx vite preview --port 4173`: serve `dist/` after a build.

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
- **Data-built text:** the shared helpers at the end of `seo-meta.js` build the spot intro, the "Surf season" paragraph (nearest buoy with history from `/locations/climatology`) and the buoy "Monthly averages" table. Both `prerender-content.js` and the React components (`SpotAbout`, `BuoyClimate`) call them. Google indexes the page after JavaScript runs and React replaces the static HTML, so lasting text must render in React too, from the same helpers and inputs. The nearest buoy comes from `nearestTo` over `/locations/geojson`, never `find_closest`. Units: feet and °F first, metric in brackets.
- **Region pages and the buoy index:** `/spots/{region}` (one per subregion, `groupRegions`/`regionSlug`) and `/buoys` are prerendered and have React pages (`pages/region.tsx`, `pages/buoys.tsx`) built from the same helpers. Regions with fewer than `REGION_MIN_SPOTS` spots get `noindex,follow` and stay out of the sitemap. Each indexable buoy belongs to the region of its nearest spot (`buoyRegions`), which is how `/buoys` and region pages list buoys. Spot breadcrumbs go through the region; buoy breadcrumbs go through Buoys. Region pages show a next-day wave range per spot, static only and inside volatile markers.
- **Static-only 3-day forecast:** spot pages get "Surf forecast, issued …" from `/spots/forecast-summaries`, inside volatile markers, with days before the spot's local build date dropped. React shows the full forecast instead. NWS `wave_period_s` (the seas' dominant period) goes with the wave heights; a swell shows only its own `swell_period_s`. Both endpoints are optional at build time: on failure the build warns and leaves the sections out.
- **Daily rebuild:** `.github/workflows/daily-rebuild.yml` POSTs to the Render deploy hook in the `RENDER_DEPLOY_HOOK` secret at 13:17 UTC.
- **Sitemap `lastmod`:** spot and buoy pages keep their previous `lastmod` until their content hash changes.
  - The manifest is `{ [path]: { hash, lastmod } }`. The hash covers the title, the description, the body and the noindex flag.
  - Wrap anything that changes every build (such as a daily forecast) in `<!--sd:volatile-->…<!--/sd:volatile-->` so it stays out of the hash.
  - Static pages use the hand-kept `STATIC_LASTMOD` in `prerender.js`: bump a date only when that page's content changes.
  - To test carry-over offline, set `INDEXNOW_PREVIOUS_MANIFEST=<earlier dist manifest>`.
- **IndexNow:** pings only run when `INDEXNOW_ENABLED=true`, which is set on the production build only.

## Typography
- Body and UI text: Inter (the theme default). Display text (hero names, section headings, big numbers): Space Grotesk, set once as `theme.typography.fontFamilyDisplay` in `src/config/theme.ts`.
- Use it in `sx` as `fontFamily: 'fontFamilyDisplay'`, never a hard-coded font name. Fonts are self-hosted via `@fontsource` (weights 600 and 700 for Space Grotesk), imported in `src/main.tsx`.

## Docs
- `docs/seo-project.md`: background on the prerender approach. Its code samples are outdated; the files above are the source of truth.
- `docs/site-updates-v2.md`: the May 2026 visual refresh handoff. Its display font (Bricolage Grotesque) was replaced by Space Grotesk in Dec 2026; see the note in its Typography section.
- `docs/surf-condition-criteria.md`, `data-flow-and-component-hierarchy.md`, `home-page-variations.md`.
