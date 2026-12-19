import { useMemo } from 'react';
import { buoyRegions, groupRegions, isIndexableBuoy } from 'config/seo-meta';
import { useAllBuoys, useAllSpots } from './useLocationData';

/**
 * Regions, indexable buoys and their region assignments, built from the same
 * inputs and helpers as the static build so both render the same lists.
 */
export const useRegions = () => {
  const spotsQuery = useAllSpots();
  const buoysQuery = useAllBuoys();
  const spots = spotsQuery.data;
  const buoys = buoysQuery.data;

  const derived = useMemo(() => {
    if (!spots || !buoys) return null;
    const indexableBuoys = buoys.filter((b) => isIndexableBuoy(b, spots));
    return {
      regions: groupRegions(spots),
      buoys,
      assignments: buoyRegions(indexableBuoys, spots),
    };
  }, [spots, buoys]);

  return {
    data: derived,
    isLoading: spotsQuery.isPending || buoysQuery.isPending,
    isError: spotsQuery.isError || buoysQuery.isError,
    error: spotsQuery.error ?? buoysQuery.error,
  };
};
