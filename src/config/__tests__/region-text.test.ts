import { describe, it, expect } from 'vitest';
import {
  buoyRegions,
  groupRegions,
  isIndexableRegion,
  nearbyRegions,
  regionBuoys,
  regionIntroSentences,
  regionMeta,
  regionSlug,
  DESCRIPTION_MAX,
} from 'config/seo-meta';

const spot = (name: string, region: string, lat: number, forecast: 'full' | 'partial' | null = 'full') => ({
  id: lat,
  name,
  subregion_name: region,
  latitude: lat,
  longitude: -122,
  forecast,
});

describe('regionSlug', () => {
  it('drops accents and punctuation', () => {
    expect(regionSlug(' Baja  Norte (Ensenada) ')).toBe('baja-norte-ensenada');
    expect(regionSlug('Galápagos')).toBe('galapagos');
  });
});

describe('groupRegions', () => {
  it('keeps first-seen order, skips spots without a region and averages position', () => {
    const regions = groupRegions([spot('A', 'North', 38), spot('B', 'South', 36), spot('C', 'North', 40), spot('D', '', 37)]);
    expect(regions.map((r) => [r.name, r.spots.length, r.latitude])).toEqual([
      ['North', 2, 39],
      ['South', 1, 36],
    ]);
    expect(isIndexableRegion(regions[0])).toBe(false);
  });
});

describe('regionMeta', () => {
  it('drops spot names until the description fits', () => {
    const long = 'A very long surf spot name that goes on';
    const [region] = groupRegions([spot(long, 'Region', 1), spot(long, 'Region', 2), spot(long, 'Region', 3)]);
    const { description } = regionMeta(region);
    expect(description.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(description).toBe(`Surf reports and forecasts for 3 spots in Region, including ${long} and ${long}.`);
  });
});

describe('regionIntroSentences', () => {
  const intro = (forecasts: ('full' | 'partial' | null)[]) =>
    regionIntroSentences(groupRegions(forecasts.map((f, i) => spot(`S${i}`, 'R', i, f)))[0])[1];
  it('describes forecast coverage', () => {
    expect(intro(['full', 'full'])).toBe('The National Weather Service forecast covers all 2 with swell height, period and direction.');
    expect(intro(['partial', null])).toBe('The National Weather Service forecast covers 1 of them with wave height and wind.');
    expect(intro(['full', 'partial', null])).toBe(
      'The National Weather Service forecast covers 2 of them, 1 with swell height, period and direction.'
    );
    expect(intro([null])).toBe('No National Weather Service wave forecast covers it.');
  });
});

describe('buoys and nearby regions', () => {
  const spots = [spot('A', 'North', 38), spot('B', 'South', 36)];
  const regions = groupRegions(spots);
  const buoys = [
    { location_id: 'n', latitude: 38.1, longitude: -122 },
    { location_id: 's', latitude: 35.9, longitude: -122 },
    { location_id: 'far', latitude: 0, longitude: 0 },
  ];
  it('assigns each buoy to its nearest spot\'s region and leaves out buoys out of range', () => {
    expect([...buoyRegions(buoys, spots)]).toEqual([
      ['n', 'north'],
      ['s', 'south'],
    ]);
  });
  it('falls back to buoys near the centre when none is assigned', () => {
    expect(regionBuoys(regions[0], buoys, buoyRegions(buoys, spots)).map((b) => b.location_id)).toEqual(['n']);
    // Both buoys assigned elsewhere: South lists the buoy within range of its centre
    const elsewhere = new Map([['n', 'north'], ['s', 'north']]);
    expect(regionBuoys(regions[1], buoys, elsewhere).map((b) => b.location_id)).toEqual(['s']);
  });
  it('lists other regions within range, nearest first', () => {
    expect(nearbyRegions(regions[0], regions).map((r) => r.slug)).toEqual(['south']);
    expect(nearbyRegions(regions[0], [regions[0]])).toEqual([]);
  });
});
