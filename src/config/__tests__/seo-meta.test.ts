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
  isIndexableBuoy,
  breadcrumbJsonLd,
  spotBreadcrumbs,
  spotPlaceJsonLd,
  buoyPlaceJsonLd,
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

describe('buoy names', () => {
  // Real names from /locations/geojson
  it.each([
    // Real names from /locations/geojson, one per cleanup rule
    ['Station 41108  - Wilmington Harbor, NC - (200) ', 'Wilmington Harbor, NC'], // prefix, trailing CDIP number
    ['Station 46026 - SAN FRANCISCO - 18NM West of San Francisco, CA', 'San Francisco, CA'], // offshore detail, state from the end, caps
    ['Station 48114  - 30 NM West of King Island', 'King Island'], // offshore detail with no place in front
    ['NORTH MICHIGAN- Halfway between North Manitou and Washington Islands.', 'North Michigan'], // "Halfway …"
    ['Station 44172  - Halifax Harbor, NS, Canada - 176', 'Halifax Harbor, NS, Canada'], // trailing "- 176"
    ['Station 46282  - Aptos Creek Nearshore, CA 275', 'Aptos Creek Nearshore, CA'], // trailing "CA 275"
    ['Station 46120  - Pt Wells, WA (U of Wash)', 'Pt Wells, WA'], // trailing parenthesized text
    ['Station 44029  - Buoy A01 - Massachusetts Bay ', 'Massachusetts Bay'], // station code
    ['Station 45218  - Wisconsin Shipwreck Coast NMS / Sheboygan, WI', 'Sheboygan, WI'], // "… / place"
    ['Station 42048  - TABS D', 'TABS D'], // acronym kept uppercase
    ['Station 42087  - Buccoo Reef, Buccoo Marine Park, TT', 'Buccoo Reef, TT'], // long name shortened
    ['Station 41139 ', ''], // no place
  ])('%j → %j', (name, place) => {
    expect(buoyPlace({ name, location_id: 'x' })).toBe(place);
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
    const nome = buoyMeta({ name: 'Station 46265  - Nome, AK (241)', location_id: '46265' });
    expect(nome.title).toBe('Buoy 46265 – Nome, AK: Wave Height & Water Temp | Surfe Diem');
  });

  it('falls back to NOAA Buoy {id} without a place', () => {
    expect(buoyMeta({ name: null, location_id: '46022' }).title).toBe('NOAA Buoy 46022: Wave Height & Water Temp | Surfe Diem');
  });
});

describe('isIndexableBuoy', () => {
  const spots = [{ id: 1, latitude: 36.95, longitude: -122.03 }];
  it('is true with a spot within the radius and false without one', () => {
    expect(isIndexableBuoy({ latitude: 36.77, longitude: -121.95 }, spots)).toBe(true);
    expect(isIndexableBuoy({ latitude: 50, longitude: -145 }, spots)).toBe(false);
  });
  it('is false for a buoy without coordinates', () => {
    expect(isIndexableBuoy({}, spots)).toBe(false);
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
        { '@type': 'ListItem', position: 3, name: 'Santa Cruz', item: 'https://surfe-diem.com/spots/santa-cruz' },
        { '@type': 'ListItem', position: 4, name: 'Steamer Lane', item: 'https://surfe-diem.com/spot/steamer-lane' },
      ],
    });
  });

  it("adds a spot's address and timezone only when it has them", () => {
    const place = spotPlaceJsonLd(spot) as any;
    expect(place.address.addressRegion).toBe('Santa Cruz');
    expect(place.additionalProperty.map((p: any) => p.name)).toEqual(['Timezone', 'Surf Spot Type']);
    const bare = spotPlaceJsonLd({ ...spot, subregion_name: '', timezone: '' }) as any;
    expect(bare.address).toBeUndefined();
    expect(bare.additionalProperty.map((p: any) => p.name)).toEqual(['Surf Spot Type']);
  });

  it("adds a buoy's sameAs and geo only when it has them", () => {
    const place = buoyPlaceJsonLd(buoy) as any;
    expect(place.sameAs).toBe(buoy.url);
    expect(place.geo.latitude).toBe(37.759);
    const bare = buoyPlaceJsonLd({ location_id: '1', name: 'Station 1 - X' }) as any;
    expect(bare.sameAs).toBeUndefined();
    expect(bare.geo).toBeUndefined();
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
