import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getBatchForecast } from '@features/locations/api/locations';
import { getBatchConditions } from '@features/conditions';
import { QUERY_CONFIG, QUERY_KEYS } from '../config/query-config';
import type { Favorite } from '../types';
import type { LineupData } from '../utils/lineup';

/** /batch-conditions accepts at most 25 spot ids per call */
const SPOTS_PER_CALL = 25;

/**
 * Current readings for the saved spots and buoys. Spots use /batch-conditions (NWS + buoy, same as
 * the dashboard cards); buoys use their NDBC observations from /batch-forecast.
 */
export const useLineupData = (favorites: Favorite[]) => {
  const idsOf = (type: Favorite['type']) => favorites.filter((f) => f.type === type).map((f) => String(f.id)).sort();
  const buoyIds = idsOf('buoy');
  const spotIds = idsOf('spot');

  return useQuery({
    queryKey: [QUERY_KEYS.FAVORITES_BATCH_DATA, spotIds.join(','), buoyIds.join(',')],
    queryFn: async (): Promise<LineupData> => {
      const chunks = Array.from({ length: Math.ceil(spotIds.length / SPOTS_PER_CALL) }, (_, i) =>
        spotIds.slice(i * SPOTS_PER_CALL, (i + 1) * SPOTS_PER_CALL).map(Number));
      const requests: Promise<LineupData>[] = chunks.map(async (chunk) => ({ spots: (await getBatchConditions(chunk)).results }));
      if (buoyIds.length > 0) requests.push(getBatchForecast({ buoy_ids: buoyIds }).then(({ buoys }) => ({ buoys })));

      // One failed call shouldn't hide what the others returned
      const settled = await Promise.allSettled(requests);
      const loaded = settled.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
      if (loaded.length === 0) throw new Error('Failed to load lineup conditions');
      return {
        spots: loaded.flatMap((part) => part.spots ?? []),
        buoys: loaded.flatMap((part) => part.buoys ?? []),
        isIncomplete: loaded.length < settled.length,
      };
    },
    enabled: favorites.length > 0,
    staleTime: QUERY_CONFIG.STALE_TIME.SHORT,
    gcTime: QUERY_CONFIG.GC_TIME.SHORT,
    // Adding or removing one item keeps the other cards' readings on screen while the new set loads
    placeholderData: keepPreviousData,
  });
};
