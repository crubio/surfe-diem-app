import { describe, it, expect } from 'vitest';
import {
  climatologyBuoy,
  formatHeightRange,
  seasonSummary,
  seasonSentences,
  spotIntroSentences,
  type ClimatologyMonth,
} from 'config/seo-meta';

const months = (heights: number[], water?: number[]): ClimatologyMonth[] =>
  heights.map((h, i) => ({ month: i + 1, wvht_mean_m: h, dpd_mean_s: 10, mwd_mode: 'W', wtmp_mean_c: water?.[i] ?? null }));

describe('formatHeightRange', () => {
  it('shows one value when both ends round to the same feet', () => {
    expect(formatHeightRange(1.5, 1.6)).toBe('5 ft (1.6 m)');
    expect(formatHeightRange(1.5, 2.1)).toBe('5–7 ft (1.5–2.1 m)');
  });
});

describe('climatologyBuoy', () => {
  const buoys = [
    { location_id: 'near', name: 'Station near', latitude: 37.0, longitude: -122.0 },
    { location_id: 'far', name: 'Station far', latitude: 37.5, longitude: -122.0 },
  ];
  it('skips the nearest buoy when too few months have a wave height', () => {
    const clim = { near: { months: [...months([1, 1]), ...months(Array(10).fill(NaN))] }, far: { months: months(Array(12).fill(1)), years_with_data: [2020, 2021] } };
    const found = climatologyBuoy(buoys, 37.0, -122.0, clim);
    expect(found?.location_id).toBe('far');
    expect(found?.years).toBe(2);
  });
  it('is null when no buoy with history is in range', () => {
    expect(climatologyBuoy(buoys, 10, 10, { near: { months: months(Array(12).fill(1)) } })).toBeNull();
    expect(climatologyBuoy(buoys, 37, -122, null)).toBeNull();
  });
});

describe('seasonSummary', () => {
  it('is null with fewer than six months', () => {
    expect(seasonSummary(months([1, 2, 3]))).toBeNull();
  });
  it('orders a winter season across the new year', () => {
    const s = seasonSummary(months([3, 2.9, 1, 1, 1, 0.5, 0.4, 0.6, 1, 1, 1, 3.1]))!;
    expect(s.bigMonths).toEqual(['Dec', 'Jan', 'Feb']);
    expect(s.calmMonths).toEqual(['Jun', 'Jul', 'Aug']);
  });
  it('leaves water temperature out when too few months have it', () => {
    expect(seasonSummary(months(Array(12).fill(1), [10, 11]))!.waterMinC).toBeNull();
  });
});

describe('seasonSentences', () => {
  const summary = seasonSummary(months([3, 2.9, 1, 1, 1, 0.5, 0.4, 0.6, 1, 1, 1, 3.1], Array(12).fill(15)))!;
  it('names the buoy and distance, or "that buoy" when the intro named it', () => {
    expect(seasonSentences(summary, { label: 'Buoy 1', distance: 4, years: 10 })[0]).toBe(
      'Based on 10 years of readings from Buoy 1, 4 mi away.'
    );
    expect(seasonSentences(summary, { label: 'Buoy 1', distance: 4, years: 10, sameAsNearest: true })[0]).toBe(
      'Based on 10 years of readings from that buoy.'
    );
    expect(seasonSentences(summary, { label: 'Buoy 1', years: 10 })[0]).toBe('Based on 10 years of readings from Buoy 1.');
  });
  it('drops the water sentence without water data', () => {
    const dry = seasonSummary(months(Array(12).fill(1)))!;
    expect(seasonSentences(dry, { label: 'B', years: 1 })).toHaveLength(3);
    expect(seasonSentences(null, { label: 'B', years: 1 })).toEqual([]);
  });
});

describe('spotIntroSentences', () => {
  it('mentions the nearest buoy only when one is in range', () => {
    const spot = { name: 'Pipeline', subregion_name: 'North Shore Oahu' };
    expect(spotIntroSentences(spot, null)).toEqual(['Pipeline is a surf spot in North Shore Oahu.']);
    expect(spotIntroSentences(spot, { location_id: '51201', name: 'Station 51201 - Waimea Bay, HI', distance: 4 })).toHaveLength(2);
  });
});
