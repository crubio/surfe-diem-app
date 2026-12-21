import { QueryClient, DefaultOptions, Query } from '@tanstack/react-query';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';
import { QUERY_CONFIG } from 'config/query-config';

const queryConfig: DefaultOptions = {
  queries: {
    throwOnError: false,
    refetchOnWindowFocus: false,
    retry: false,
    // Must be >= the persister maxAge, otherwise restored queries are garbage collected
    gcTime: QUERY_CONFIG.PERSIST.MAX_AGE,
  },
};

export const queryClient = new QueryClient({ defaultOptions: queryConfig });

// Query keys that are user-specific (location, favorites, search, ask) and must never be written to localStorage
const NON_PERSISTED_KEYS = new Set<unknown>([
  'geolocation',
  'closest_spots',
  'nearby_buoys',
  'buoy_index_spots',
  'batch_recommendations',
  'favorites-batch-data',
  'search',
  'ask-status',
]);

// Whole-site lists (hundreds of KB together). Re-serialising them on every cache write blocks the
// main thread; the browser's HTTP cache (API Cache-Control) keeps them instead. Matched only as
// one-element keys: ['spots', id, isSlug] is a single spot and is persisted.
const LARGE_LIST_KEYS = new Set<unknown>([
  'spots',
  'surf_spots',
  'locations',
  'spots/geojson',
  'locations/geojson',
  'locations/climatology',
]);

export const shouldPersistQuery = (query: Pick<Query, 'queryKey' | 'state'>): boolean =>
  query.state.status === 'success' &&
  !NON_PERSISTED_KEYS.has(query.queryKey[0]) &&
  !(query.queryKey.length === 1 && LARGE_LIST_KEYS.has(query.queryKey[0]));

const hasStorage = (): boolean => {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    // Accessing localStorage can throw (blocked cookies, private mode)
    return false;
  }
};

// The sync persister swallows quota/serialisation errors; storage is undefined when unavailable
const persister = createSyncStoragePersister({
  storage: hasStorage() ? window.localStorage : undefined,
  key: 'surfe-diem-query-cache',
  throttleTime: 1000,
});

export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister,
  maxAge: QUERY_CONFIG.PERSIST.MAX_AGE,
  buster: QUERY_CONFIG.PERSIST.CACHE_VERSION,
  dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
};
