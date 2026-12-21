import { describe, it, expect } from 'vitest';
import { shouldPersistQuery } from '../react-query';

const q = (key: unknown[], status: 'success' | 'error' | 'pending') =>
  ({ queryKey: key, state: { status } }) as unknown as Parameters<typeof shouldPersistQuery>[0];

describe('shouldPersistQuery', () => {
  it('persists successful public data queries', () => {
    expect(shouldPersistQuery(q(['spots', 12, false], 'success'))).toBe(true);
  });

  it('skips queries that have not succeeded', () => {
    expect(shouldPersistQuery(q(['spots'], 'error'))).toBe(false);
    expect(shouldPersistQuery(q(['spots'], 'pending'))).toBe(false);
  });

  it('skips user-specific queries (location, favorites, search, ask)', () => {
    for (const key of ['geolocation', 'closest_spots', 'favorites-batch-data', 'search', 'ask-status']) {
      expect(shouldPersistQuery(q([key, 1], 'success'))).toBe(false);
    }
  });

  it('skips whole-site lists but keeps single items under the same key', () => {
    expect(shouldPersistQuery(q(['spots'], 'success'))).toBe(false);
    expect(shouldPersistQuery(q(['spots/geojson'], 'success'))).toBe(false);
    expect(shouldPersistQuery(q(['spots', 'pipeline', true], 'success'))).toBe(true);
  });
});
