/**
 * @file Static page bodies written into #root at build time; React's createRoot
 * replaces them on load. Each section matches a section of the React page and
 * uses the same config/seo-meta helpers.
 */
import {
  NEARBY_TEXT,
  NEARBY_SPOTS_LIMIT,
  NEARBY_BUOYS_LIMIT,
  FEATURED_SPOT_SLUGS,
  buoyLabel,
  buoyPath,
  spotPath,
  cleanName,
  coverageText,
  formatMiles,
  nearestTo,
  formatHeight,
  formatHeightRange,
  climatologyBuoy,
  seasonSummary,
  seasonSentences,
  spotIntroSentences,
  monthlyRows,
  MONTHLY_COLUMNS,
  SEASON_TEXT,
  SEASON_MIN_MONTHS,
  REGION_TEXT,
  BUOYS_TEXT,
  regionPath,
  regionSlug,
  regionIntroSentences,
  regionBuoys,
  nearbyRegions,
} from './src/config/seo-meta.js';

export const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Colors from config/theme.ts. body:has() stops applying once React replaces the static content. */
const STYLE = `<style>
.sd-static{max-width:760px;margin:0 auto;padding:32px 16px 48px;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#082834;line-height:1.5}
.sd-static a{color:#006978}
.sd-static nav{font-size:.875rem}
.sd-static h1{font-size:2.25rem;line-height:1.1;margin:.4em 0 .2em}
.sd-static h2{font-size:1.125rem;margin:1.75em 0 .25em}
.sd-static h3{font-size:.75rem;letter-spacing:.16em;margin:1.25em 0 .25em;color:#7a98a4}
.sd-static ul{list-style:none;padding:0;margin:0}
.sd-static li{display:flex;justify-content:space-between;gap:16px;padding:6px 0;border-bottom:1px solid rgba(0,90,110,.08)}
.sd-static .sd-muted{color:#5b7079;font-size:.875rem}
.sd-static .sd-table{overflow-x:auto}
.sd-static table{border-collapse:collapse;width:100%;font-size:.8125rem}
.sd-static th,.sd-static td{text-align:left;padding:4px 8px;border-bottom:1px solid rgba(0,90,110,.08);white-space:nowrap}
.sd-static th{color:#5b7079;font-weight:600}
body:has(.sd-static){background:#eef7fb}
@media (prefers-color-scheme:dark){
body:has(.sd-static){background:#06161d}
.sd-static{color:#e6edf3}.sd-static a{color:#1ed6e6}.sd-static .sd-muted{color:#9fb3b9}
.sd-static li,.sd-static th,.sd-static td{border-color:rgba(255,255,255,.08)}.sd-static th{color:#9fb3b9}
}
</style>`;

const page = (inner) => `${STYLE}<main class="sd-static">${inner}</main>`;

const placeList = (heading, places) =>
  places.length === 0
    ? ''
    : `<h3>${escapeHtml(heading)}</h3><ul>${places
        .map(
          (p) =>
            `<li><a href="/${escapeHtml(p.path)}">${escapeHtml(p.label)}</a><span class="sd-muted">${escapeHtml(formatMiles(p.distance))}</span></li>`
        )
        .join('')}</ul>`;

const nearbySection = (title, intro, groups) => {
  const lists = groups.map((g) => placeList(g.heading, g.places)).join('');
  if (!intro && !lists) return '';
  return `<section><h2>${escapeHtml(title)}</h2><p class="sd-muted">${escapeHtml(NEARBY_TEXT.subtitle)}</p>${
    intro ? `<p>${escapeHtml(intro)}</p>` : ''
  }${lists}</section>`;
};

const spotPlaces = (spots) =>
  spots.map((s) => ({ label: cleanName(s.name), path: spotPath(s), distance: s.distance }));

const DASH = '—';
const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
/** Degrees (direction the swell or wind comes from) to a 16-point compass name */
export const compassPoint = (deg) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];

const table = (headings, rows) =>
  `<div class="sd-table"><table><thead><tr>${headings.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c ?? DASH)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;

const DEFAULT_TZ = 'America/Los_Angeles';
const dateFormat = (timeZone, options) => {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone, ...options });
  } catch {
    return new Intl.DateTimeFormat('en-US', { timeZone: DEFAULT_TZ, ...options });
  }
};
/** 'YYYY-MM-DD' for `date` in `timeZone` */
const localDate = (date, timeZone) => {
  const p = Object.fromEntries(
    dateFormat(timeZone, { year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(date)
      .map((x) => [x.type, x.value])
  );
  return `${p.year}-${p.month}-${p.day}`;
};

// wave_period_s is NWS wavePeriod, which its marine text reads as the seas' dominant
// period, so it goes with the wave heights. The swell gets only its own period
// (the API's docs/swell-partitions.md).
const wavesText = (d) =>
  `${formatHeightRange(d.wave_height_min_m, d.wave_height_max_m)}${
    Number.isFinite(d.wave_period_s) ? ` at ${Math.round(d.wave_period_s)} s` : ''
  }`;

const swellText = (d) => {
  if (!Number.isFinite(d.swell_height_m)) return null;
  return [
    formatHeight(d.swell_height_m),
    Number.isFinite(d.swell_period_s) ? `at ${Math.round(d.swell_period_s)} s` : null,
    Number.isFinite(d.swell_direction_deg) ? `from the ${compassPoint(d.swell_direction_deg)}` : null,
  ].filter(Boolean).join(' ');
};

const windText = (d) =>
  Number.isFinite(d.wind_speed_max_kmh)
    ? `up to ${Math.round(d.wind_speed_max_kmh / 1.609344)} mph (${Math.round(d.wind_speed_max_kmh)} km/h)${
        Number.isFinite(d.wind_direction_deg) ? ` from the ${compassPoint(d.wind_direction_deg)}` : ''
      }`
    : null;

/** Upcoming-days forecast table; volatile because it changes every build. Empty when no day is left. */
const forecastSection = (spot, forecast, now, generatedAt) => {
  const tz = spot.timezone || DEFAULT_TZ;
  const today = localDate(now, tz);
  const days = (forecast?.days ?? []).filter((d) => d.date >= today);
  if (days.length === 0) return '';
  const issued = forecast.issued_at ?? generatedAt;
  const issuedText = issued && !Number.isNaN(new Date(issued).getTime())
    ? dateFormat(tz, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(issued))
    : null;
  const dayFormat = dateFormat('UTC', { weekday: 'short', month: 'short', day: 'numeric' });
  const rows = days.map((d) => [
    dayFormat.format(new Date(`${d.date}T12:00:00Z`)),
    wavesText(d),
    swellText(d),
    windText(d),
  ]);
  return `<!--sd:volatile--><section><h2>Surf forecast${issuedText ? `, issued ${escapeHtml(issuedText)}` : ''}</h2>${table(
    ['Day', 'Waves', 'Swell', 'Wind'],
    rows
  )}</section><!--/sd:volatile-->`;
};

const seasonSection = (spot, nearbyBuoys, buoys, climatology) => {
  const cb = climatologyBuoy(buoys, spot.latitude, spot.longitude, climatology);
  const summary = cb && seasonSummary(cb.months);
  if (!summary) return '';
  const text = seasonSentences(summary, {
    label: buoyLabel(cb),
    distance: cb.distance,
    years: cb.years,
    sameAsNearest: cb.location_id === nearbyBuoys[0]?.location_id,
  });
  return `<section><h2>${escapeHtml(SEASON_TEXT.spotTitle)}</h2><p>${escapeHtml(text.join(' '))}</p></section>`;
};

export const spotBody = (spot, spots, buoys, extras = {}) => {
  const { climatology = null, forecasts = null, forecastsGeneratedAt = null, now = new Date() } = extras;
  const region = cleanName(spot.subregion_name);
  const nearbyBuoys = nearestTo(buoys, spot.latitude, spot.longitude, {
    limit: NEARBY_BUOYS_LIMIT,
    keyOf: (b) => b.location_id,
  });
  const nearbySpots = nearestTo(spots, spot.latitude, spot.longitude, {
    limit: NEARBY_SPOTS_LIMIT,
    excludeKey: spot.id,
  });
  return page(
    `<nav aria-label="Breadcrumb"><a href="/">Surfe Diem</a> › <a href="/spots">Surf spots</a>${
      region ? ` › <a href="/${escapeHtml(regionPath({ slug: regionSlug(region) }))}">${escapeHtml(region)}</a>` : ''
    }</nav>` +
      `<h1>${escapeHtml(cleanName(spot.name))}</h1>` +
      `<p class="sd-muted">${[
        region,
        `${spot.latitude.toFixed(3)}, ${spot.longitude.toFixed(3)}`,
        spot.timezone,
      ]
        .filter(Boolean)
        .map(escapeHtml)
        .join(' · ')}</p>` +
      `<p>${escapeHtml(spotIntroSentences(spot, nearbyBuoys[0]).join(' '))}</p>` +
      seasonSection(spot, nearbyBuoys, buoys, climatology) +
      forecastSection(spot, forecasts?.[spot.slug], now, forecastsGeneratedAt) +
      nearbySection(NEARBY_TEXT.spotTitle, coverageText(spot.forecast), [
        {
          heading: NEARBY_TEXT.buoys,
          places: nearbyBuoys.map((b) => ({ label: buoyLabel(b), path: buoyPath(b), distance: b.distance })),
        },
        { heading: NEARBY_TEXT.spots, places: spotPlaces(nearbySpots) },
      ])
  );
};

const monthlySection = (buoy, entry) => {
  const months = entry?.months ?? [];
  if (months.length < SEASON_MIN_MONTHS) return '';
  const years = entry.years_with_data?.length ?? 0;
  const text = seasonSentences(seasonSummary(months), { label: buoyLabel(buoy), years });
  return `<section><h2>${escapeHtml(SEASON_TEXT.buoyTitle)}</h2>` +
    (text.length ? `<p>${escapeHtml(text.join(' '))}</p>` : '') +
    `<p class="sd-muted">${escapeHtml(SEASON_TEXT.buoyNote(years))}</p>` +
    table(MONTHLY_COLUMNS.map(([, h]) => h), monthlyRows(months).map((r) => MONTHLY_COLUMNS.map(([k]) => r[k]))) +
    '</section>';
};

export const buoyBody = (buoy, spots, extras = {}) => {
  const { climatology = null } = extras;
  const nearbySpots = nearestTo(spots, buoy.latitude, buoy.longitude, { limit: NEARBY_SPOTS_LIMIT });
  const facts = [buoy.description, buoy.location ? String(buoy.location).split('(')[0].trim() : null].filter(Boolean);
  return page(
    `<nav aria-label="Breadcrumb"><a href="/">Surfe Diem</a> › <a href="/buoys">Buoys</a></nav>` +
      `<h1>${escapeHtml(buoyLabel(buoy))}</h1>` +
      (facts.length ? `<p class="sd-muted">${facts.map(escapeHtml).join(' · ')}</p>` : '') +
      (buoy.url
        ? `<p>Station page at NOAA's National Data Buoy Center: <a href="${escapeHtml(buoy.url)}" rel="noopener">${escapeHtml(buoy.url)}</a></p>`
        : '') +
      monthlySection(buoy, climatology?.[buoy.location_id]) +
      nearbySection(NEARBY_TEXT.buoyTitle, null, [{ heading: NEARBY_TEXT.spots, places: spotPlaces(nearbySpots) }])
  );
};

/** Spot links grouped by subregion in API order, like the /spots page */
export const spotsIndexBody = (spots) => {
  const groups = new Map();
  for (const spot of spots) {
    const region = cleanName(spot.subregion_name);
    if (!groups.has(region)) groups.set(region, []);
    groups.get(region).push(spot);
  }
  const sections = [...groups]
    .map(
      ([region, list]) =>
        `<section><h2>${link(`/${regionPath({ slug: regionSlug(region) })}`, region)}</h2><ul>${list
          .map((s) => `<li><a href="/${escapeHtml(spotPath(s))}">${escapeHtml(cleanName(s.name))}</a></li>`)
          .join('')}</ul></section>`
    )
    .join('');
  return page(`<h1>Surf Spots</h1><p class="sd-muted">${spots.length} spots across all regions</p>${sections}`);
};

const link = (href, label) => `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;

/** Home page: H1 and intro, links to /spots and /map, and the featured spots present in `spots` */
export const homeBody = (spots) => {
  const bySlug = new Map(spots.filter((s) => s.slug).map((s) => [s.slug, s]));
  const featured = FEATURED_SPOT_SLUGS.map((slug) => bySlug.get(slug)).filter(Boolean);
  return page(
    '<h1>Free surf reports &amp; forecasts</h1>' +
      '<p>Surfe Diem provides a free surf report and surf forecast for about 2,000 surf spots, with live data from about 400 NOAA buoys. ' +
      'Forecasts and buoy readings come from the National Weather Service and NOAA. No ads, no signup, no login.</p>' +
      `<p>${link('/spots', 'Browse all surf spots')} · ${link('/buoys', 'NOAA buoys')} · ${link('/map', 'Explore the map')}</p>` +
      (featured.length
        ? `<section><h2>Popular surf spots</h2><ul>${featured
            .map((s) => `<li>${link(`/${spotPath(s)}`, cleanName(s.name))}</li>`)
            .join('')}</ul></section>`
        : '')
  );
};

/** About page; mirrors the heading, mission, "why" and data-source text of src/pages/about.tsx */
export const aboutBody = () =>
  page(
    '<h1>About Surfe Diem</h1>' +
      '<p>Free surf reports and current conditions — no ads, no signup, no login.</p>' +
      `<p>${link('/spots', 'Surf spots')} · ${link('/map', 'Explore')}</p>` +
      '<section><h2>Our mission</h2><p>Surfe Diem is dedicated to providing real-time surf conditions, forecasts, and spot information. ' +
      'Always free - no ads, no signup, no login.</p></section>' +
      '<section><h2>Why Surfe Diem?</h2><p>We focus on providing clean, reliable data without clutter. Our interface is designed for ' +
      'quick access to swell conditions, forecasts, tides &amp; well known surf spot specific info.</p></section>' +
      '<section><h2>Data sources</h2><ul>' +
      '<li><a href="https://www.ndbc.noaa.gov/" rel="noopener">NOAA National Data Buoy Center (NDBC)</a></li>' +
      '<li><a href="https://www.weather.gov/" rel="noopener">National Weather Service (NWS)</a></li>' +
      '<li><a href="https://openweathermap.org/" rel="noopener">OpenWeatherMap API</a></li>' +
      '<li>Community-contributed spot data</li></ul></section>'
  );

/** Map page; mirrors the visible header of src/pages/map.tsx (the map itself is client-only) */
export const mapBody = () =>
  page(
    '<p class="sd-muted">Buoys and Surf spots</p><h1>Explore</h1>' +
      `<p>${link('/spots', 'Browse all surf spots')} · ${link('/', 'Home')}</p>`
  );

const COVERAGE_LABEL = { full: 'Swell forecast', partial: 'Wave forecast' };

/** First forecast day on or after the spot's local date, as "Sat 5–7 ft (1.5–2.1 m)"; '' when none */
const nextDayWaves = (spot, forecast, now) => {
  const today = localDate(now, spot.timezone || DEFAULT_TZ);
  const day = (forecast?.days ?? []).find((d) => d.date >= today);
  if (!day || !Number.isFinite(day.wave_height_min_m) || !Number.isFinite(day.wave_height_max_m)) return '';
  const weekday = dateFormat('UTC', { weekday: 'short' }).format(new Date(`${day.date}T12:00:00Z`));
  return `<!--sd:volatile-->${escapeHtml(`${weekday} ${formatHeightRange(day.wave_height_min_m, day.wave_height_max_m)}`)}<!--/sd:volatile-->`;
};

const regionLink = (region) => link(`/${regionPath(region)}`, region.name);

/** Region page: spots with forecast coverage and next-day waves, season, buoys, nearby regions */
export const regionBody = (region, extras = {}) => {
  const { regions = [], buoys = [], assignments = new Map(), climatology = null, forecasts = null, now = new Date() } = extras;
  const cb = climatologyBuoy(buoys, region.latitude, region.longitude, climatology);
  const summary = cb && seasonSummary(cb.months);
  const season = summary
    ? `<section><h2>${escapeHtml(SEASON_TEXT.spotTitle)}</h2><p>${escapeHtml(
        seasonSentences(summary, { label: buoyLabel(cb), years: cb.years }).join(' ')
      )}</p></section>`
    : '';
  const spotItems = region.spots
    .map((s) => {
      const label = COVERAGE_LABEL[s.forecast] ?? 'Buoy data';
      const waves = nextDayWaves(s, forecasts?.[s.slug], now);
      return `<li>${link(`/${spotPath(s)}`, cleanName(s.name))}<span class="sd-muted">${escapeHtml(label)}${
        waves ? ` · ${waves}` : ''
      }</span></li>`;
    })
    .join('');
  const regionBuoyList = regionBuoys(region, buoys, assignments);
  const buoySection = regionBuoyList.length
    ? `<section><h2>${escapeHtml(REGION_TEXT.buoys)}</h2><ul>${regionBuoyList
        .map((b) => `<li>${link(`/${buoyPath(b)}`, buoyLabel(b))}</li>`)
        .join('')}</ul></section>`
    : '';
  const near = nearbyRegions(region, regions);
  const nearSection = near.length
    ? `<section><h2>${escapeHtml(REGION_TEXT.nearby)}</h2><ul>${near
        .map((r) => `<li>${regionLink(r)}<span class="sd-muted">${escapeHtml(formatMiles(r.distance))}</span></li>`)
        .join('')}</ul></section>`
    : '';
  return page(
    `<nav aria-label="Breadcrumb"><a href="/">Surfe Diem</a> › <a href="/spots">Surf spots</a> › ${escapeHtml(region.name)}</nav>` +
      `<h1>${escapeHtml(region.name)} Surf Report &amp; Forecast</h1>` +
      `<p>${escapeHtml(regionIntroSentences(region).join(' '))}</p>` +
      season +
      `<section><h2>${escapeHtml(REGION_TEXT.spots)}</h2><ul>${spotItems}</ul></section>` +
      buoySection +
      nearSection
  );
};

/** /buoys: indexable buoys grouped under the region of their nearest spot */
export const buoysIndexBody = ({ regions = [], buoys = [], assignments = new Map() }) => {
  const sections = regions
    .map((region) => {
      const list = buoys
        .filter((b) => assignments.get(b.location_id) === region.slug)
        .sort((a, b) => buoyLabel(a).localeCompare(buoyLabel(b)));
      if (list.length === 0) return '';
      return `<section><h2>${regionLink(region)}</h2><ul>${list
        .map((b) => `<li>${link(`/${buoyPath(b)}`, buoyLabel(b))}</li>`)
        .join('')}</ul></section>`;
    })
    .join('');
  return page(
    `<nav aria-label="Breadcrumb"><a href="/">Surfe Diem</a> › Buoys</nav>` +
      `<h1>${escapeHtml(BUOYS_TEXT.heading)}</h1><p>${escapeHtml(BUOYS_TEXT.intro(assignments.size))}</p>${sections}`
  );
};
