import { describe, it, expect } from 'vitest';
import type { BatchConditionsResult, BuoyBatchData, Favorite, Spot } from '../../types';
import { bestOfLineup, buildLineup, formatReadingAge, sortLineup } from '../lineup';

const spot = (id: string | number, name = `Spot ${id}`): Favorite => ({ id, type: 'spot', name, addedAt: '2026-01-01T00:00:00Z' });
const buoy: Favorite = { id: '46042', type: 'buoy', name: 'Station 46042 - MONTEREY - 27NM WNW of Monterey, CA', addedAt: '2026-01-01T00:00:00Z' };

const conditions = (spot_id: number, heightM: number, periodS: number, windKmh: number | null = 8) =>
  ({
    spot_id,
    conditions: {
      primary_swell_height: heightM, primary_swell_period: periodS, primary_swell_direction: 292,
      swell_power_source: 'nws', wind_speed: windKmh, wind_direction: 90,
    },
  } as unknown as BatchConditionsResult);

const buoyData = {
  id: '46042', name: 'MONTEREY', weather: {},
  observation: [{ observed_at: new Date(Date.now() - 25 * 60000).toISOString() }, { swell_height: '7.9 ft', period: '19.0 sec', direction: 'WNW' }],
} as unknown as BuoyBatchData;

describe('buildLineup', () => {
  it('reads a spot: feet, period, compass direction, wind and a rating', () => {
    const [item] = buildLineup([spot('40')], { spots: [conditions(40, 1.5, 16)] });
    expect(item.reading?.heightFt).toBeCloseTo(4.92, 1);
    expect(item.reading).toMatchObject({ periodS: 16, direction: 'WNW' });
    expect(item.detail).toBe('Wind 5 mph E');
    expect(item.score).not.toBeNull();
  });

  it('reads a buoy from the API unit strings, with a short name and no surf rating', () => {
    const [item] = buildLineup([buoy], { buoys: [buoyData] });
    expect(item.label).toBe('Monterey, CA');
    expect(item.reading).toEqual({ heightFt: 7.9, periodS: 19, direction: 'WNW', directionDeg: 292.5 });
    expect(item.score).toBeNull();
    expect(item.detail).toBe('Measured 25 min ago');
  });

  it('leaves out reading and rating when there is no data', () => {
    const items = buildLineup([spot('1'), buoy], { spots: [{ spot_id: 1, conditions: null }], buoys: [{ ...buoyData, observation: null }] });
    items.forEach((item) => expect(item).toMatchObject({ reading: null, score: null, detail: null }));
  });

  it('links by slug once the spot list is known, by id until then', () => {
    expect(buildLineup([spot('40')])[0].to).toBe('/spot/40');
    expect(buildLineup([spot(40)], undefined, [{ id: 40, slug: 'steamer-lane' } as Spot])[0].to).toBe('/spot/steamer-lane');
  });
});

describe('sorting and the best spot', () => {
  const favorites = [spot('1'), buoy, spot('2'), spot('3')];
  const lineup = buildLineup(favorites, { buoys: [buoyData], spots: [conditions(1, 0.3, 6, 40), conditions(2, 1.5, 18), conditions(3, 1.5, 18)] });

  it('keeps saved order, or puts the best rated first and unrated last', () => {
    expect(sortLineup(lineup, 'saved').map((i) => i.favorite.id)).toEqual(['1', '46042', '2', '3']);
    expect(sortLineup(lineup, 'best').map((i) => i.favorite.id)).toEqual(['2', '3', '1', '46042']);
  });

  it('names the best spot and counts ties', () => {
    expect(bestOfLineup(lineup)).toMatchObject({ item: { favorite: { id: '2' } }, tied: 1 });
  });

  it('names nothing for a single rated spot or when all are tied', () => {
    expect(bestOfLineup(lineup.slice(0, 2))).toBeNull();
    expect(bestOfLineup(lineup.slice(2))).toBeNull();
  });
});

describe('formatReadingAge', () => {
  const now = Date.parse('2026-01-02T00:00:00Z');
  it.each([
    ['2026-01-01T23:59:50Z', 'Measured just now'],
    ['2026-01-01T23:20:00Z', 'Measured 40 min ago'],
    ['2026-01-01T21:00:00Z', 'Measured 3 hr ago'],
    ['2025-12-28T00:00:00Z', 'Measured 5 days ago'],
    [undefined, null],
    ['nonsense', null],
  ])('%s → %s', (iso, text) => expect(formatReadingAge(iso, now)).toBe(text));
});
