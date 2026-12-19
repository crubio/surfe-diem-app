import { useQuery } from '@tanstack/react-query';
import { getLocation, getLatestObservation, getLocationBuoyNearby, getSurfSpotClosest, getClimatology, getGeoJsonLocations, getSurfSpotsGeoJson, toBuoyPoints, toSpotPoints } from '@features/locations/api/locations';
import { QUERY_KEYS, QUERY_CONFIG } from '../config/query-config';

/**
 * Hook for fetching a single location by ID
 */
export const useLocation = (locationId: string | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.LOCATION, locationId],
    queryFn: () => getLocation(locationId!),
    enabled: !!locationId,
  });
};

/**
 * Hook for fetching latest observation for a location
 */
export const useLatestObservation = (locationId: string | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.LATEST_OBSERVATION, locationId],
    queryFn: () => getLatestObservation(locationId!),
    enabled: !!locationId,
  });
};

/**
 * Hook for fetching nearby buoys to a location
 */
export const useNearbyBuoys = (latitude: number | undefined, longitude: number | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.NEARBY_BUOYS, latitude, longitude],
    queryFn: () => getLocationBuoyNearby(longitude!, latitude!),
    enabled: !!latitude && !!longitude,
    staleTime: QUERY_CONFIG.STALE_TIME.SHORT,
  });
};

/**
 * Hook for fetching surf spots within 100 mi of a point, nearest first.
 * Empty when there are none (the API answers 404).
 */
export const useNearbySpots = (latitude: number | undefined, longitude: number | undefined) => {
  return useQuery({
    queryKey: [QUERY_KEYS.CLOSEST_SPOTS, latitude, longitude],
    queryFn: () => getSurfSpotClosest(latitude!, longitude!).catch(() => []),
    enabled: !!latitude && !!longitude,
    staleTime: QUERY_CONFIG.STALE_TIME.SHORT,
  });
};

/**
 * Hook for fetching all location data for a specific location
 */
export const useLocationData = (locationId: string | undefined) => {
  const location = useLocation(locationId);
  const latestObservation = useLatestObservation(locationId);

  return {
    location,
    latestObservation,
    isLoading: location.isPending || latestObservation.isPending,
    isError: location.isError || latestObservation.isError,
  };
}; 

/**
 * Every buoy with coordinates, from the same /locations/geojson request the map
 * uses (shared cache). Feeds the nearest-buoy text the static pages also build.
 */
export const useAllBuoys = () => {
  return useQuery({
    queryKey: [QUERY_KEYS.LOCATIONS_GEOJSON],
    queryFn: getGeoJsonLocations,
    select: toBuoyPoints,
    staleTime: QUERY_CONFIG.STALE_TIME.DAY,
    retry: 2,
  });
};

/** Monthly buoy climatology by station id; changes about yearly */
export const useClimatology = () => {
  return useQuery({
    queryKey: [QUERY_KEYS.LOCATIONS_CLIMATOLOGY],
    queryFn: getClimatology,
    staleTime: QUERY_CONFIG.STALE_TIME.DAY,
    retry: 2,
  });
};

/**
 * Every spot with coordinates, from the same /spots/geojson request the map
 * uses (shared cache). Feeds the region pages and the buoy index.
 */
export const useAllSpots = () => {
  return useQuery({
    queryKey: [QUERY_KEYS.SPOTS_GEOJSON],
    queryFn: getSurfSpotsGeoJson,
    select: toSpotPoints,
    staleTime: QUERY_CONFIG.STALE_TIME.DAY,
    retry: 2,
  });
};
