/**
 * @file Page titles, descriptions, canonical URLs and "nearby" helpers, shared
 * by prerender.js (Node, build time) and the client. Plain JS so Node can
 * import it directly; types are in seo-meta.d.ts.
 */

export const SITE_URL = 'https://surfe-diem.com';
export const SITE_NAME = 'Surfe Diem';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.jpg`;

/** Same limits as the API's find_closest routes, so build-time lists match what the page fetches */
export const NEARBY_RADIUS_MI = 100;
export const NEARBY_SPOTS_LIMIT = 8;
export const NEARBY_BUOYS_LIMIT = 3;

/** Headings for the "nearby" section, shared by the static HTML and the page */
export const NEARBY_TEXT = {
  spotTitle: 'Around this spot',
  buoyTitle: 'Around this buoy',
  subtitle: `Within ${NEARBY_RADIUS_MI} miles`,
  buoys: 'Nearest NOAA buoys',
  spots: 'Nearby surf spots',
};

export const STATIC_PAGES = {
  home: {
    path: '',
    title: 'Surfe Diem – Free Surf Report & Forecast',
    description:
      'Free surf report and forecast for about 2,000 surf spots, plus live data from about 400 NOAA buoys. Data from NOAA and the NWS. No ads, no signup.',
  },
  about: {
    path: 'about',
    title: 'About Us | Surfe Diem',
    description:
      'Surfe Diem provides a free surf report, surf forecast and NOAA buoy data in one clean place, with no ads, no signup and no login.',
  },
  map: {
    path: 'map',
    title: 'Global Surf Spot & Buoy Map | Surfe Diem',
    description:
      'Interactive map of about 2,000 surf spots and 400 NOAA buoys. Find a surf spot, then open its free surf report, forecast and nearby buoy data.',
  },
  buoys: {
    path: 'buoys',
    title: 'NOAA Buoys: Wave Height & Water Temp | Surfe Diem',
    description:
      'Live wave height, wave period and water temperature from NOAA buoys near surf spots, grouped by region, with 10-year monthly averages for each buoy.',
  },
  spots: {
    path: 'spots',
    title: 'Surf Spots | Surfe Diem',
    description:
      'Browse about 2,000 surf spots by region and open a free surf report and surf forecast for each, with NOAA buoy data nearby. No ads, no signup.',
  },
};

/** Spots with the most Search impressions; linked from the home page body */
export const FEATURED_SPOT_SLUGS = [
  'bocas-del-toro',
  'higgins-beach',
  'popoyo-outer-reef',
  'playa-el-rey',
  'cocoa-beach-pier',
  'mokuleia',
  'four-mile',
  'mizata',
  'bahoruco',
  'ventura-point',
  'spanish-house',
  'ala-moana-beach-park',
  'oval-beach',
  'mission-beach',
  'grover-beach',
  'barra-de-la-cruz',
  'sombrio',
];

/** Collapses and trims whitespace ("Jug Handle State Beach " → "Jug Handle State Beach") */
export const cleanName = (name) => String(name ?? '').replace(/\s+/g, ' ').trim();

export const spotPath = (spot) => `spot/${spot.slug || spot.id}`;
export const buoyPath = (buoy) => `location/${buoy.location_id}`;
export const canonicalUrl = (path) => (path ? `${SITE_URL}/${path}` : SITE_URL);

/**
 * Title and text per NWS coverage level ('full' | 'partial' | null from the
 * API). Each claim holds for every spot at that level.
 */
const COVERAGE = {
  full: {
    title: 'Surf Report & Forecast',
    description: 'hourly NOAA swell height, period and direction, plus wind',
    text: 'Hourly forecast of swell height, period and direction, and wind, from the National Weather Service (NOAA).',
  },
  partial: {
    title: 'Surf Report & Forecast',
    description: 'hourly NOAA wave height and wind',
    text: "Hourly forecast of wave height and wind from the National Weather Service (NOAA). NWS doesn't split the waves into separate swells along this stretch of coast.",
  },
  none: {
    title: 'Surf Spot',
    description: null,
    text: 'No National Weather Service wave forecast covers this spot. When a nearby NOAA buoy is reporting, this page shows its latest reading.',
  },
};

const coverageFor = (forecast) => COVERAGE[forecast] ?? COVERAGE.none;

export const coverageText = (forecast) => coverageFor(forecast).text;

/** Longest title Google shows without truncating (roughly) */
export const TITLE_MAX = 60;

/** Appends " | Surfe Diem" only when the whole title stays within TITLE_MAX */
const withSiteName = (title) => {
  const full = `${title} | ${SITE_NAME}`;
  return full.length <= TITLE_MAX ? full : title;
};

export const spotMeta = (spot) => {
  const name = cleanName(spot.name);
  const region = cleanName(spot.subregion_name);
  const coverage = coverageFor(spot.forecast);
  return {
    path: spotPath(spot),
    title: withSiteName(`${name} ${coverage.title}${region ? ` – ${region}` : ''}`),
    description: coverage.description
      ? `${name} surf report and forecast${region ? ` for ${region}` : ''}: ${coverage.description}. Free, no ads.`
      : `${name} surf spot${region ? ` in ${region}` : ''}: location, map and nearby surf spots. Free, no ads.`,
  };
};

/** Two-letter codes kept uppercase: US states/territories, Canadian provinces, and a few countries NOAA names use */
const CODES = new Set(
  (
    'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY ' +
    'SE SW NE NW PR VI GU AS MP NS NB NL PE QC BC ON MB SK AB YT NT NU TT DO'
  ).split(' ')
);
/** Acronyms (not names) that appear in buoy titles; kept uppercase */
const ACRONYMS = new Set(['TABS', 'TGLO', 'OOI', 'GERG', 'SCCOOS', 'NOAA', 'CDIP', 'UAF', 'USM', 'VCU', 'NMS', 'FRF', 'DWR', 'CO2', 'MERHAB', 'WFS', 'MBM', 'SPURS']);
const STATE_AT_END = /,\s*([A-Z]{2})$/;

const titleCaseWord = (word) => {
  if (/\d/.test(word) || !/^[A-Z'’]+$/.test(word)) return word; // has digits (MBM1, GB17) or is not all-caps
  if (word.length === 1) return word;
  if (word.length === 2 ? CODES.has(word) : ACRONYMS.has(word)) return word;
  if (word.length > 2 && !/[AEIOUY]/.test(word)) return word; // no vowels: an initialism (PNC, CHR, PWS)
  return word[0] + word.slice(1).toLowerCase();
};

/** Title-cases each SHOUTING word (letters/digits/apostrophes), leaving punctuation alone */
const fixCaps = (text) => text.replace(/[A-Za-z0-9'’]+/g, titleCaseWord);

const MAX_PLACE_LENGTH = 30;

/**
 * Short, readable place part of a buoy name:
 *   "Station 46265  - Nome, AK (241)"                      → "Nome, AK"
 *   "Station 46026 - SAN FRANCISCO - 18NM West of San Francisco, CA" → "San Francisco, CA"
 * Drops the "Station <id> -" prefix, trailing CDIP numbers and parentheses,
 * offshore detail ("18NM West of …"), station codes ("Buoy A01 -", "C22 -"),
 * and converts SHOUTING words to Title Case; names over 30 characters are
 * shortened where it can be done safely. May be '' (no place).
 */
export const buoyPlace = (buoy) => {
  let place = cleanName(buoy.name);
  place = place.replace(/^Station\s+\S+\s*-?\s*/i, '');
  place = place
    .replace(/(\s*\([^)]*\))+\s*$/, '') // trailing "(241)", "(U of Wash)"
    .replace(/\s+-\s+\d{2,3}$/, '') // "Halifax Harbor, NS, Canada - 176"
    .replace(/(,\s*[A-Z]{2})\s+\d{2,3}$/, '$1') // "Aptos Creek Nearshore, CA 275"
    .replace(/\s*-\s*Halfway\b.*$/i, '')
    .replace(/-\s*$/, '')
    .trim();

  // Offshore detail: "HEAD - 18NM West of Somewhere, CA" → "HEAD, CA"
  const offshore = place.match(/^(.*?)[\s-]*\b\d+\s*NM\b\s*(.*)$/i);
  if (offshore) {
    const head = offshore[1].replace(/[\s,-]+$/, '').replace(/,(?=\S)/, ', ');
    const tail = offshore[2].replace(/^.*?\bof\s+/i, '').replace(/\s+,/, ',').trim();
    const tailState = tail.match(/,\s*([A-Z]{2})$/)?.[1];
    if (!head) place = tail;
    else place = STATE_AT_END.test(head) || !tailState ? head : `${head}, ${tailState}`;
  }

  place = place
    .replace(/^Buoy\s+[A-Z0-9-]+\s+-\s+(?=\S)/i, '') // "Buoy A01 - Massachusetts Bay"
    .replace(/^[A-Z]{0,4}\d+\s+-\s+(?=\S)/, '') // "C22 - Loop Current …", "GB17 - South Green Bay"
    .replace(/^.* \/ /, '') // "Wisconsin Shipwreck Coast NMS / Sheboygan, WI"
    .replace(/,(?=\S)/, ', ')
    .replace(/\s+,/g, ',')
    .trim();
  place = fixCaps(place);

  if (place.length > MAX_PLACE_LENGTH) {
    place = place.replace(/\s+Surface Mooring\b/, ' Mooring');
    if (place.length > MAX_PLACE_LENGTH && place.includes(',')) {
      // Keep the first part and the state/country code ("Buccoo Reef, Buccoo Marine Park, TT" → "Buccoo Reef, TT")
      const parts = place.split(',').map((p) => p.trim());
      const last = parts[parts.length - 1];
      place = /^[A-Z]{2}$/.test(last) && parts.length > 1 ? `${parts[0]}, ${last}` : parts[0];
    }
    if (place.length > MAX_PLACE_LENGTH) place = place.replace(/\s+Buoy(?=,|$)/, '');
    if (place.length > MAX_PLACE_LENGTH && place.includes(' - ')) place = place.split(' - ')[0];
  }
  return place ? place[0].toUpperCase() + place.slice(1) : '';
};

export const buoyLabel = (buoy) => {
  const place = buoyPlace(buoy);
  return place ? `Buoy ${buoy.location_id} – ${place}` : `Buoy ${buoy.location_id}`;
};

export const buoyMeta = (buoy) => {
  const place = buoyPlace(buoy);
  const id = buoy.location_id;
  return {
    path: buoyPath(buoy),
    title: place
      ? withSiteName(`Buoy ${id} – ${place}: Wave Height & Water Temp`)
      : withSiteName(`NOAA Buoy ${id}: Wave Height & Water Temp`),
    description: `Wave height, wave period and water temperature from NOAA buoy ${id}${place ? ` (${place})` : ''}, where the station reports them. Free, no ads.`,
  };
};

const EARTH_RADIUS_MI = 3958.8;
const toRad = (deg) => (deg * Math.PI) / 180;

export const milesBetween = (lat1, lng1, lat2, lng2) => {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MI * Math.asin(Math.sqrt(a));
};

export const formatMiles = (miles) => (miles < 1 ? '<1 mi' : `${Math.round(miles)} mi`);

/**
 * Places within NEARBY_RADIUS_MI of a point, nearest first, each with `distance` (mi).
 * Items need numeric latitude/longitude; `excludeKey` drops the place itself.
 */
export const nearestTo = (items, lat, lng, { limit, keyOf = (item) => item.id, excludeKey } = {}) => {
  // The great-circle distance is at least the latitude difference times the Earth's
  // radius, so anything further than that in latitude can be skipped before the
  // full calculation (and the object copy). Region pages call this for every buoy.
  const maxDLat = (NEARBY_RADIUS_MI / EARTH_RADIUS_MI) * (180 / Math.PI);
  const out = [];
  for (const item of items) {
    if (Math.abs(item.latitude - lat) >= maxDLat || keyOf(item) === excludeKey) continue;
    const distance = milesBetween(lat, lng, item.latitude, item.longitude);
    if (distance < NEARBY_RADIUS_MI) out.push({ ...item, distance });
  }
  return out.sort((a, b) => a.distance - b.distance).slice(0, limit);
};

/**
 * True when at least one spot is within NEARBY_RADIUS_MI of the buoy. Buoys with
 * no surf spot nearby make thin pages and are noindexed. Spots need numeric
 * latitude/longitude.
 */
export const isIndexableBuoy = (buoy, spots) => {
  if (!Number.isFinite(buoy.latitude) || !Number.isFinite(buoy.longitude)) return false;
  const usable = spots.filter((s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude));
  return nearestTo(usable, buoy.latitude, buoy.longitude, { limit: 1 }).length > 0;
};

// --- Structured data (schema.org JSON-LD), used by prerender.js and the client ---

const SCHEMA_CONTEXT = 'https://schema.org';
const prop = (name, value) => ({ '@type': 'PropertyValue', name, value });

/** BreadcrumbList for items [{ name, path }]; path '' is the home page */
export const breadcrumbJsonLd = (items) => ({
  '@context': SCHEMA_CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    item: canonicalUrl(item.path),
  })),
});

export const spotBreadcrumbs = (spot) => {
  const region = cleanName(spot.subregion_name);
  return [
    { name: SITE_NAME, path: '' },
    { name: 'Surf spots', path: 'spots' },
    ...(region ? [{ name: region, path: regionPath({ slug: regionSlug(region) }) }] : []),
    { name: cleanName(spot.name), path: spotPath(spot) },
  ];
};

export const buoyBreadcrumbs = (buoy) => [
  { name: SITE_NAME, path: '' },
  { name: 'Buoys', path: 'buoys' },
  { name: buoyLabel(buoy), path: buoyPath(buoy) },
];

export const spotPlaceJsonLd = (spot) => {
  const name = cleanName(spot.name);
  const region = cleanName(spot.subregion_name);
  const timezone = cleanName(spot.timezone);
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Place',
    name,
    description: `Surf spot${region ? ` in ${region}` : ''}. ${coverageText(spot.forecast)}`,
    geo: { '@type': 'GeoCoordinates', latitude: spot.latitude, longitude: spot.longitude },
    // addressCountry omitted: spot data has no country
    ...(region ? { address: { '@type': 'PostalAddress', addressRegion: region } } : {}),
    url: canonicalUrl(spotPath(spot)),
    additionalProperty: [...(timezone ? [prop('Timezone', timezone)] : []), prop('Surf Spot Type', 'Ocean Surf Spot')],
  };
};

export const buoyPlaceJsonLd = (buoy) => {
  const place = buoyPlace(buoy);
  const location = buoy.location ? String(buoy.location).split('(')[0].trim() : '';
  const data = {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Place',
    name: buoyLabel(buoy),
    description: `NOAA buoy ${buoy.location_id}${place ? ` (${place})` : ''}: wave height, wave period and water temperature where the station reports them.`,
    url: canonicalUrl(buoyPath(buoy)),
    additionalProperty: [prop('Buoy Type', 'NOAA Weather Buoy'), ...(location ? [prop('Location', location)] : [])],
  };
  if (buoy.url) data.sameAs = buoy.url;
  if (Number.isFinite(buoy.latitude) && Number.isFinite(buoy.longitude)) {
    data.geo = { '@type': 'GeoCoordinates', latitude: buoy.latitude, longitude: buoy.longitude };
  }
  return data;
};

/** [WebSite, Organization] for the home page */
export const homeJsonLd = () => [
  { '@context': SCHEMA_CONTEXT, '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
  {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/wave-32.png`,
  },
];

// ---- Data-built page text (Phase 2) -----------------------------------------
// Shared by prerender-content.js (static HTML) and the React spot and buoy pages,
// so the text Google indexes after rendering matches the static HTML.

const M_TO_FT = 3.28084;
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "5 ft (1.5 m)". Feet first to match the live pages; metric for searches in metres. */
export const formatHeight = (m) => `${Math.round(m * M_TO_FT)} ft (${m.toFixed(1)} m)`;

/** "5–7 ft (1.5–2.1 m)", or one value when both ends round the same in feet */
export const formatHeightRange = (minM, maxM) => {
  const [lo, hi] = [Math.round(minM * M_TO_FT), Math.round(maxM * M_TO_FT)];
  return lo === hi ? formatHeight(maxM) : `${lo}–${hi} ft (${minM.toFixed(1)}–${maxM.toFixed(1)} m)`;
};

/** "58 °F (14 °C)" */
export const formatTemp = (c) => `${Math.round((c * 9) / 5 + 32)} °F (${Math.round(c)} °C)`;

/** Joins ["Dec", "Jan", "Feb"] as "Dec, Jan and Feb" */
const joinList = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

/** Fewest months of buoy history worth summarising as a season */
export const SEASON_MIN_MONTHS = 6;

/**
 * The nearest buoy within NEARBY_RADIUS_MI that has climatology, with `distance`
 * (mi) and its `months` rows; null when none. `climatology` is the API's
 * /locations/climatology `buoys` map, keyed by station id (buoy.location_id).
 */
export const climatologyBuoy = (buoys, lat, lng, climatology) => {
  if (!climatology) return null;
  // Enough months with a wave height for seasonSummary, so a buoy with thin data
  // doesn't hide a slightly farther one with a full record
  const usable = (id) =>
    (climatology[id]?.months ?? []).filter((r) => Number.isFinite(r.wvht_mean_m)).length >= SEASON_MIN_MONTHS;
  const withData = buoys.filter((b) => usable(b.location_id));
  const [nearest] = nearestTo(withData, lat, lng, { limit: 1, keyOf: (b) => b.location_id });
  return nearest ? { ...nearest, months: climatology[nearest.location_id].months, years: climatology[nearest.location_id].years_with_data?.length ?? 0 } : null;
};

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * Season from monthly buoy rows: the three months with the highest mean wave
 * height (in calendar order) and their averages, the three calmest, and the
 * water temperature range. Null with fewer than SEASON_MIN_MONTHS rows.
 */
export const seasonSummary = (months) => {
  const rows = (months ?? []).filter((r) => Number.isFinite(r.wvht_mean_m));
  if (rows.length < SEASON_MIN_MONTHS) return null;
  const byHeight = [...rows].sort((a, b) => b.wvht_mean_m - a.wvht_mean_m);
  // Calendar order, starting after the biggest gap so a winter run reads "Dec, Jan and Feb"
  const calendar = (rs) => {
    const sorted = [...rs].sort((a, b) => a.month - b.month);
    const gapAfter = (i) => (sorted[(i + 1) % sorted.length].month - sorted[i].month + 12) % 12;
    let start = 0;
    sorted.forEach((_, i) => {
      if (gapAfter(i) > gapAfter((start + sorted.length - 1) % sorted.length)) start = (i + 1) % sorted.length;
    });
    return [...sorted.slice(start), ...sorted.slice(0, start)];
  };
  const big = calendar(byHeight.slice(0, 3));
  const calm = calendar(byHeight.slice(-3));
  const periods = big.map((r) => r.dpd_mean_s).filter(Number.isFinite);
  const water = rows.map((r) => r.wtmp_mean_c).filter(Number.isFinite);
  return {
    bigMonths: big.map((r) => MONTHS[r.month - 1]),
    bigHeightM: mean(big.map((r) => r.wvht_mean_m)),
    bigPeriodS: periods.length ? mean(periods) : null,
    bigDirection: big.find((r) => r.mwd_mode)?.mwd_mode ?? null,
    calmMonths: calm.map((r) => MONTHS[r.month - 1]),
    calmHeightM: mean(calm.map((r) => r.wvht_mean_m)),
    waterMinC: water.length >= SEASON_MIN_MONTHS ? Math.min(...water) : null,
    waterMaxC: water.length >= SEASON_MIN_MONTHS ? Math.max(...water) : null,
  };
};

/**
 * Season paragraph for a spot or buoy page, as sentences. `source` is
 * { label, distance?, years, sameAsNearest? } for the buoy the numbers come from.
 * Distance is left out on the buoy's own page; sameAsNearest says "that buoy"
 * when the intro already named it.
 */
export const seasonSentences = (summary, source) => {
  if (!summary) return [];
  const where = source.sameAsNearest
    ? 'that buoy'
    : source.distance == null
      ? source.label
      : `${source.label}, ${formatMiles(source.distance)} away`;
  const span = source.years > 1 ? `${source.years} years` : 'the available years';
  const detail = [
    summary.bigPeriodS ? `${Math.round(summary.bigPeriodS)} s` : null,
    summary.bigDirection ? `from the ${summary.bigDirection}` : null,
  ].filter(Boolean);
  const out = [
    `Based on ${span} of readings from ${where}.`,
    `Waves are biggest in ${joinList(summary.bigMonths)}, averaging ${formatHeight(summary.bigHeightM)}${detail.length ? ` at ${detail.join(' ')}` : ''}.`,
    `The calmest months are ${joinList(summary.calmMonths)}, averaging ${formatHeight(summary.calmHeightM)}.`,
  ];
  if (summary.waterMinC != null) {
    out.push(`Water temperature ranges from ${formatTemp(summary.waterMinC)} to ${formatTemp(summary.waterMaxC)} through the year.`);
  }
  return out;
};

/** Intro sentences for a spot page: where it is and the nearest buoy, if any is in range */
export const spotIntroSentences = (spot, nearestBuoy) => {
  const name = cleanName(spot.name);
  const region = cleanName(spot.subregion_name);
  const out = [region ? `${name} is a surf spot in ${region}.` : `${name} is a surf spot.`];
  if (nearestBuoy) out.push(`The nearest NOAA buoy is ${buoyLabel(nearestBuoy)}, ${formatMiles(nearestBuoy.distance)} away.`);
  return out;
};

/** Rows for a buoy's monthly averages table, January first; missing values are null */
export const monthlyRows = (months) =>
  [...(months ?? [])]
    .sort((a, b) => a.month - b.month)
    .map((r) => ({
      month: MONTHS[r.month - 1],
      height: Number.isFinite(r.wvht_mean_m) ? formatHeight(r.wvht_mean_m) : null,
      bigDays: Number.isFinite(r.wvht_p90_m) ? formatHeight(r.wvht_p90_m) : null,
      period: Number.isFinite(r.dpd_mean_s) ? `${Math.round(r.dpd_mean_s)} s` : null,
      direction: r.mwd_mode ?? null,
      water: Number.isFinite(r.wtmp_mean_c) ? formatTemp(r.wtmp_mean_c) : null,
    }));

/** Table headings for monthlyRows, in column order */
export const MONTHLY_COLUMNS = [
  ['month', 'Month'],
  ['height', 'Avg wave height'],
  ['bigDays', 'Big days (90th pct)'],
  ['period', 'Avg period'],
  ['direction', 'Usual direction'],
  ['water', 'Water temp'],
];

/** Heading and note shared by the season sections */
export const SEASON_TEXT = {
  spotTitle: 'Surf season',
  buoyTitle: 'Monthly averages',
  buoyNote: (years) =>
    `Averages of hourly readings from this buoy over ${years > 1 ? `${years} years` : 'the available years'} (2016–2025), from NOAA’s National Data Buoy Center.`,
};

// ---- Region pages and the buoy index (Phase 3) -------------------------------

/** URL slug for a subregion name: "North Shore Oahu" -> "north-shore-oahu" */
export const regionSlug = (name) =>
  cleanName(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const regionPath = (region) => `spots/${region.slug}`;

/** Regions with fewer spots are thin pages: prerendered but noindexed and left out of the sitemap */
export const REGION_MIN_SPOTS = 3;
/** How far away a region can be and still be listed as nearby (between centres) */
export const NEARBY_REGION_RADIUS_MI = 300;
export const NEARBY_REGIONS_LIMIT = 4;

/**
 * Spots grouped by subregion, in the order regions first appear (API order, like
 * /spots). Each region is { name, slug, spots, latitude, longitude }, the
 * position being the mean of its spots. Spots need numeric latitude/longitude.
 */
export const groupRegions = (spots) => {
  const byName = new Map();
  for (const spot of spots) {
    const name = cleanName(spot.subregion_name);
    if (!name) continue;
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name).push(spot);
  }
  return [...byName].map(([name, members]) => ({
    name,
    slug: regionSlug(name),
    spots: members,
    latitude: members.reduce((a, s) => a + s.latitude, 0) / members.length,
    longitude: members.reduce((a, s) => a + s.longitude, 0) / members.length,
  }));
};

export const isIndexableRegion = (region) => region.spots.length >= REGION_MIN_SPOTS;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Longest meta description Google shows without truncating (roughly) */
export const DESCRIPTION_MAX = 160;

export const regionMeta = (region) => {
  const n = region.spots.length;
  const base = `Surf reports and forecasts for ${plural(n, 'spot')} in ${region.name}`;
  // As many spot names as fit (up to 3)
  let description = `${base}.`;
  for (let k = Math.min(3, n); k >= 1; k--) {
    const names = joinList(region.spots.slice(0, k).map((s) => cleanName(s.name)));
    const candidate = `${base}${n > 1 ? ', including ' : ': '}${names}.`;
    if (candidate.length <= DESCRIPTION_MAX) {
      description = candidate;
      break;
    }
  }
  return {
    path: regionPath(region),
    title: withSiteName(`${region.name} Surf Report & Forecast`),
    description,
  };
};

/** Intro sentences for a region page: spot count and NWS forecast coverage */
export const regionIntroSentences = (region) => {
  const n = region.spots.length;
  const full = region.spots.filter((s) => s.forecast === 'full').length;
  const covered = full + region.spots.filter((s) => s.forecast === 'partial').length;
  const out = [`${region.name} has ${plural(n, 'surf spot')}.`];
  if (covered === 0) {
    out.push(`No National Weather Service wave forecast covers ${n === 1 ? 'it' : 'them'}.`);
  } else {
    const all = covered === n ? (n === 1 ? 'it' : `all ${n}`) : `${covered} of them`;
    out.push(
      `The National Weather Service forecast covers ${all}${
        full === 0 ? ' with wave height and wind' : full === covered ? ' with swell height, period and direction' : `, ${full} with swell height, period and direction`
      }.`
    );
  }
  return out;
};

/**
 * Region slug for each indexable buoy (location_id -> slug): the region of the
 * buoy's nearest spot. Buoys with no spot within NEARBY_RADIUS_MI are left out,
 * as they are from the sitemap.
 */
export const buoyRegions = (buoys, spots) => {
  const usable = spots.filter((s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude) && cleanName(s.subregion_name));
  const out = new Map();
  for (const buoy of buoys) {
    if (!Number.isFinite(buoy.latitude) || !Number.isFinite(buoy.longitude)) continue;
    const [nearest] = nearestTo(usable, buoy.latitude, buoy.longitude, { limit: 1 });
    if (nearest) out.set(buoy.location_id, regionSlug(nearest.subregion_name));
  }
  return out;
};

/**
 * Buoys listed on a region page: the buoys assigned to it by buoyRegions, nearest
 * to its centre first; if none, the NEARBY_BUOYS_LIMIT nearest buoys within
 * NEARBY_RADIUS_MI of its centre. Each has `distance` (mi) from the centre.
 */
export const regionBuoys = (region, buoys, assignments) => {
  const own = buoys
    .filter((b) => assignments.get(b.location_id) === region.slug)
    .map((b) => ({ ...b, distance: milesBetween(region.latitude, region.longitude, b.latitude, b.longitude) }))
    .sort((a, b) => a.distance - b.distance);
  return own.length
    ? own
    : nearestTo(buoys, region.latitude, region.longitude, { keyOf: (b) => b.location_id, limit: NEARBY_BUOYS_LIMIT });
};

/** Other regions whose centre is within NEARBY_REGION_RADIUS_MI, nearest first, with `distance` (mi) */
export const nearbyRegions = (region, regions) =>
  regions
    .filter((r) => r.slug !== region.slug)
    .map((r) => ({ ...r, distance: milesBetween(region.latitude, region.longitude, r.latitude, r.longitude) }))
    .filter((r) => r.distance < NEARBY_REGION_RADIUS_MI)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, NEARBY_REGIONS_LIMIT);

export const regionBreadcrumbs = (region) => [
  { name: SITE_NAME, path: '' },
  { name: 'Surf spots', path: 'spots' },
  { name: region.name, path: regionPath(region) },
];

export const REGION_TEXT = {
  spots: 'Surf spots',
  buoys: 'NOAA buoys',
  nearby: 'Nearby regions',
};

export const BUOYS_TEXT = {
  heading: 'NOAA buoys',
  intro: (n) =>
    `Live wave height, wave period and water temperature from ${n} NOAA buoys within ${NEARBY_RADIUS_MI} miles of a surf spot, grouped by the region of the nearest spot.`,
};
