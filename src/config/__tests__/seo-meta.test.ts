import { describe, it, expect } from 'vitest';
import {
  canonicalUrl,
  cleanName,
  spotMeta,
  buoyMeta,
  buoyLabel,
  buoyPlace,
  spotPath,
  coverageText,
  formatMiles,
  milesBetween,
  nearestTo,
  STATIC_PAGES,
  FEATURED_SPOT_SLUGS,
  TITLE_MAX,
  isIndexableBuoy,
  breadcrumbJsonLd,
  spotBreadcrumbs,
  buoyBreadcrumbs,
  spotPlaceJsonLd,
  buoyPlaceJsonLd,
  homeJsonLd,
} from 'config/seo-meta';

describe('seo-meta', () => {
  it('builds canonical URLs on the bare domain, with no trailing slash on home', () => {
    expect(canonicalUrl('')).toBe('https://surfe-diem.com');
    expect(canonicalUrl('spot/pipeline')).toBe('https://surfe-diem.com/spot/pipeline');
  });

  it('trims and collapses whitespace in names', () => {
    expect(cleanName('Jug Handle State Beach ')).toBe('Jug Handle State Beach');
    expect(cleanName('Station 46265  - Nome, AK')).toBe('Station 46265 - Nome, AK');
    expect(cleanName(null)).toBe('');
  });

  it('uses the slug for spot paths, falling back to the id', () => {
    expect(spotPath({ id: 1, slug: 'jug-handle-state-beach' })).toBe('spot/jug-handle-state-beach');
    expect(spotPath({ id: 1, slug: null })).toBe('spot/1');
  });

  it('has a home page at the root path', () => {
    expect(STATIC_PAGES.home.path).toBe('');
  });
});

describe('spotMeta by forecast coverage', () => {
  const pipeline = { id: 1950, name: 'Pipeline', slug: 'pipeline', subregion_name: 'North Shore Oahu' };

  it('promises a swell forecast only with full coverage', () => {
    const meta = spotMeta({ ...pipeline, forecast: 'full' });
    expect(meta.title).toBe('Pipeline Surf Report & Forecast – North Shore Oahu');
    expect(meta.description).toContain('swell height, period and direction');
  });

  it('promises wave height and wind, not swell, with partial coverage', () => {
    const meta = spotMeta({ ...pipeline, forecast: 'partial' });
    expect(meta.title).toContain('Surf Report & Forecast');
    expect(meta.description).toContain('wave height and wind');
    expect(meta.description).not.toContain('swell');
  });

  it('promises no forecast without NWS coverage', () => {
    const meta = spotMeta({ ...pipeline, forecast: null });
    expect(meta.title).toBe('Pipeline Surf Spot – North Shore Oahu | Surfe Diem');
    expect(meta.title.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(meta.description).not.toMatch(/forecast/i);
    expect(coverageText(null)).toContain('No National Weather Service wave forecast');
  });
});

describe('spot title length rule', () => {
  it('appends the site name only when the title stays within 60 characters', () => {
    const short = spotMeta({ id: 1, name: 'Mokuleia', slug: 'mokuleia', subregion_name: 'Oahu', forecast: 'full' });
    expect(short.title).toBe('Mokuleia Surf Report & Forecast – Oahu | Surfe Diem');
    const long = spotMeta({ id: 2, name: 'Ala Moana Beach Park', slug: 'a', subregion_name: 'South Shore Oahu', forecast: 'full' });
    expect(long.title).toBe('Ala Moana Beach Park Surf Report & Forecast – South Shore Oahu');
    expect(long.title).not.toContain('Surfe Diem');
  });
});

describe('static pages', () => {
  it('has search-word descriptions of 110–160 characters and a Surf Report & Forecast home title', () => {
    expect(STATIC_PAGES.home.title).toContain('Surf Report & Forecast');
    for (const page of Object.values(STATIC_PAGES)) {
      expect(page.title.length).toBeLessThanOrEqual(TITLE_MAX);
      expect(page.description.length).toBeGreaterThanOrEqual(110);
      expect(page.description.length).toBeLessThanOrEqual(160);
      expect(page.description).not.toMatch(/telemetry|radar/i);
    }
    expect(STATIC_PAGES.home.description).toContain('surf report');
    expect(STATIC_PAGES.map.description).toContain('NOAA buoys');
    expect(STATIC_PAGES.spots.description).toContain('surf spots');
  });

  it('lists the featured spot slugs', () => {
    expect(FEATURED_SPOT_SLUGS).toHaveLength(17);
    expect(FEATURED_SPOT_SLUGS).toContain('bocas-del-toro');
  });
});

describe('buoy names', () => {
  // Real names from /locations/geojson
  it.each([
    ['Station 41108  - Wilmington Harbor, NC - (200) ', 'Wilmington Harbor, NC'],
    ['Station 46232  - Point Loma South, CA  (191) ', 'Point Loma South, CA'],
    ['Station 44029  - Buoy A01 - Massachusetts Bay ', 'Massachusetts Bay'],
    ['Station 46026 - SAN FRANCISCO - 18NM West of San Francisco, CA', 'San Francisco, CA'],
    ['SAN FRANCISCO - 18NM West of San Francisco, CA', 'San Francisco, CA'],
    ['HALF MOON BAY - 24NM SSW of San Francisco, CA', 'Half Moon Bay, CA'],
    ['PT ARENA - 19NM North of Point Arena, CA', 'Pt Arena, CA'],
    ['GALVESTON,TX -  22 NM East of Galveston, TX', 'Galveston, TX'],
    ['CANAVERAL 20 NM East of Cape Canaveral, FL', 'Canaveral, FL'],
    ['COLUMBIA RIVER BAR - 20NM West of Columbia River Mouth', 'Columbia River Bar'],
    ['NORTH MICHIGAN- Halfway between North Manitou and Washington Islands.', 'North Michigan'],
    ['Station 48114  - 30 NM West of King Island', 'King Island'],
    ['Station 46254  - SCRIPPS Nearshore, CA (201) ', 'Scripps Nearshore, CA'],
    ['Station 46229  - UMPQUA OFFSHORE, OR (139)', 'Umpqua Offshore, OR'],
    ['Station 42048  - TABS D', 'TABS D'],
    ['Station 44172  - Halifax Harbor, NS, Canada - 176', 'Halifax Harbor, NS, Canada'],
    ['Station 46282  - Aptos Creek Nearshore, CA 275', 'Aptos Creek Nearshore, CA'],
    ['Station 46120  - Pt Wells, WA (U of Wash)', 'Pt Wells, WA'],
    ['Station 42087  - Buccoo Reef, Buccoo Marine Park, TT', 'Buccoo Reef, TT'],
    ['Station 41083  - OOI Pioneer - Mid-Atlantic Bight Southern Surface Mooring ', 'OOI Pioneer'],
    ['Station 44078  - OOI Irminger Sea Surface Mooring ', 'OOI Irminger Sea Mooring'],
    ['Station 45218  - Wisconsin Shipwreck Coast NMS / Sheboygan, WI', 'Sheboygan, WI'],
    ['Station 44067  - Potomac River, Near HWY 301', 'Potomac River, Near Hwy 301'],
    ['Barnegat, NJ (209)', 'Barnegat, NJ'],
    ['Station 41139 ', ''],
  ])('%j → %j', (name, place) => {
    expect(buoyPlace({ name, location_id: 'x' })).toBe(place);
  });

  it('never leaves offshore distances in a place', () => {
    expect(buoyPlace({ name: 'ORANGE BEACH - 44 NM SE of Mobile, AL', location_id: 'x' })).toBe('Orange Beach, AL');
    expect(buoyPlace({ name: 'PORTLAND - 12 NM Southeast of Portland,ME', location_id: 'x' })).toBe('Portland, ME');
  });

  it('labels a buoy by id and place, or id alone', () => {
    expect(buoyLabel({ name: 'Station 46265  - Nome, AK (241)', location_id: '46265' })).toBe('Buoy 46265 – Nome, AK');
    expect(buoyLabel({ name: 'Station 41139 ', location_id: '41139' })).toBe('Buoy 41139');
  });
});

describe('buoyMeta', () => {
  const sf = { name: 'Station 46026 - SAN FRANCISCO - 18NM West of San Francisco, CA', location_id: '46026' };

  it('puts the id, place and what is measured in the title, with the site name only if it fits', () => {
    const meta = buoyMeta(sf);
    expect(meta.title).toBe('Buoy 46026 – San Francisco, CA: Wave Height & Water Temp');
    expect(meta.title.length).toBeLessThanOrEqual(TITLE_MAX);
    const nome = buoyMeta({ name: 'Station 46265  - Nome, AK (241)', location_id: '46265' });
    expect(nome.title).toBe('Buoy 46265 – Nome, AK: Wave Height & Water Temp | Surfe Diem');
    expect(nome.title.length).toBeLessThanOrEqual(TITLE_MAX);
  });

  it('falls back to NOAA Buoy {id} without a place', () => {
    expect(buoyMeta({ name: null, location_id: '46022' }).title).toBe('NOAA Buoy 46022: Wave Height & Water Temp | Surfe Diem');
  });

  it('describes what the buoy measures, NOAA and the place, and ends with Free, no ads.', () => {
    const { description } = buoyMeta(sf);
    expect(description).toMatch(/^Wave height, wave period and water temperature/);
    expect(description).toContain('NOAA buoy 46026');
    expect(description).toContain('San Francisco, CA');
    expect(description.endsWith('Free, no ads.')).toBe(true);
    expect(description.length).toBeLessThanOrEqual(160);
  });
});

describe('isIndexableBuoy', () => {
  const spots = [{ id: 1, latitude: 36.95, longitude: -122.03 }];
  it('is true with a spot within the radius and false without one', () => {
    expect(isIndexableBuoy({ latitude: 36.77, longitude: -121.95 }, spots)).toBe(true);
    expect(isIndexableBuoy({ latitude: 50, longitude: -145 }, spots)).toBe(false);
  });
  it('is false for a buoy without coordinates or when there are no spots', () => {
    expect(isIndexableBuoy({}, spots)).toBe(false);
    expect(isIndexableBuoy({ latitude: 36.77, longitude: -121.95 }, [])).toBe(false);
  });
});

describe('structured data', () => {
  const spot = {
    id: 7, name: 'Steamer Lane ', slug: 'steamer-lane', subregion_name: 'Santa Cruz',
    timezone: 'America/Los_Angeles', latitude: 36.951, longitude: -122.026, forecast: 'full' as const,
  };
  const buoy = {
    location_id: '46026', name: 'Station 46026 - SAN FRANCISCO - 18NM West of San Francisco, CA',
    description: 'Waverider', location: '37.759N 122.833W (37°45\'33" N 122°49\'59" W)',
    url: 'https://www.ndbc.noaa.gov/station_page.php?station=46026', latitude: 37.759, longitude: -122.833,
  };

  it('builds a BreadcrumbList with absolute URLs', () => {
    expect(breadcrumbJsonLd(spotBreadcrumbs(spot))).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Surfe Diem', item: 'https://surfe-diem.com' },
        { '@type': 'ListItem', position: 2, name: 'Surf spots', item: 'https://surfe-diem.com/spots' },
        { '@type': 'ListItem', position: 3, name: 'Steamer Lane', item: 'https://surfe-diem.com/spot/steamer-lane' },
      ],
    });
  });

  it('breadcrumbs a buoy under Map', () => {
    expect(buoyBreadcrumbs(buoy)).toEqual([
      { name: 'Surfe Diem', path: '' },
      { name: 'Map', path: 'map' },
      { name: 'Buoy 46026 – San Francisco, CA', path: 'location/46026' },
    ]);
  });

  it('describes a spot as a Place', () => {
    const place = spotPlaceJsonLd(spot) as any;
    expect(place['@type']).toBe('Place');
    expect(place.name).toBe('Steamer Lane');
    expect(place.description).toContain('Surf spot in Santa Cruz');
    expect(place.geo).toEqual({ '@type': 'GeoCoordinates', latitude: 36.951, longitude: -122.026 });
    expect(place.address.addressRegion).toBe('Santa Cruz');
    expect(place.url).toBe('https://surfe-diem.com/spot/steamer-lane');
    expect(place.additionalProperty.map((p: any) => p.name)).toEqual(['Timezone', 'Surf Spot Type']);
  });

  it('describes a buoy as a Place with sameAs and geo', () => {
    const place = buoyPlaceJsonLd(buoy) as any;
    expect(place.name).toBe('Buoy 46026 – San Francisco, CA');
    expect(place.url).toBe('https://surfe-diem.com/location/46026');
    expect(place.sameAs).toBe(buoy.url);
    expect(place.geo.latitude).toBe(37.759);
    expect(place.description).toContain('NOAA buoy 46026');
    const bare = buoyPlaceJsonLd({ location_id: '1', name: 'Station 1 - X' }) as any;
    expect(bare.sameAs).toBeUndefined();
    expect(bare.geo).toBeUndefined();
  });

  it('home has a WebSite and an Organization', () => {
    const [site, org] = homeJsonLd() as any[];
    expect(site).toMatchObject({ '@type': 'WebSite', name: 'Surfe Diem', url: 'https://surfe-diem.com' });
    expect(org).toMatchObject({ '@type': 'Organization', name: 'Surfe Diem', logo: 'https://surfe-diem.com/wave-32.png' });
  });
});

describe('nearby places', () => {
  it('measures great-circle miles', () => {
    // Santa Cruz to San Francisco, ~61 mi
    expect(milesBetween(36.95, -122.03, 37.77, -122.42)).toBeCloseTo(60.6, 0);
  });

  it('keeps places within 100 mi, nearest first, without the place itself', () => {
    const places = [
      { id: 1, latitude: 36.95, longitude: -122.03 }, // itself
      { id: 2, latitude: 37.77, longitude: -122.42 }, // ~60 mi
      { id: 3, latitude: 36.97, longitude: -122.0 }, // ~2 mi
      { id: 4, latitude: 34.0, longitude: -118.5 }, // LA, too far
    ];
    const near = nearestTo(places, 36.95, -122.03, { limit: 8, excludeKey: 1 });
    expect(near.map((p) => p.id)).toEqual([3, 2]);
    expect(nearestTo(places, 36.95, -122.03, { limit: 1, excludeKey: 1 }).map((p) => p.id)).toEqual([3]);
  });

  it('formats distances in whole miles', () => {
    expect(formatMiles(0.4)).toBe('<1 mi');
    expect(formatMiles(12.6)).toBe('13 mi');
  });
});
