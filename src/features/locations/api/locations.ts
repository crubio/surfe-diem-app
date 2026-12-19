import type { ClimatologyMap } from 'config/seo-meta';
import { GeoJSON } from '@features/maps/types';
import {axios} from '../../../lib/axios';
import {API_ROUTES} from '../../../utils/routing'
import { BuoyLocation, BuoyLocationLatestObservation, BuoyNearestType } from '../../../types';
import { Spot, Buoy } from '../../../types/core';
import { BatchForecastResponse, ApiResponse } from '../../../types/api';

type QueryParams = {
  limit?: number;
  search?: string;
}

type SearchParams = {
  q: string;
  limit?: number;
}

type BatchForecastParams = {
  buoy_ids?: string[];
  spot_ids?: number[];
}

/**
 * Type for observations
 * Sample response:
 * [
 * {
      "wave_height": "3.6 ft",
      "peak_period": "18 sec",
      "water_temp": "68.9 °F"
    }
 * ]
 */
export const getSearchResults = async <T = Record<string, unknown>>(params: SearchParams): Promise<T[]> => {
  return axios.get(API_ROUTES.SEARCH, {
    params: params
  }).then((response) => {
    return response.data;
  }).catch(() => {
    // If the search fails, return an empty array
    return [];
  })
}

export const getSurfSpots = async (params?: QueryParams): Promise<ApiResponse<Spot[]>> => {
  return axios.get(API_ROUTES.SURF_SPOTS, {
    params: params
  }).then((response) => {
    const successResponse: ApiResponse<Spot[]> = {
      status: 'success' as const,
      data: response.data,
      timestamp: new Date().toISOString()
    };
    return successResponse;
  }).catch((error) => {
    const errorResponse: ApiResponse<Spot[]> = {
      status: 'error' as const,
      data: null,
      timestamp: new Date().toISOString(),
      error: {
        code: error.code || 'UNKNOWN_ERROR',
        message: error.message || 'An unknown error occurred'
      }
    };
    return errorResponse;
  });
}

export const getSurfSpot = async (id: string | number | undefined): Promise<Spot> => {
  return axios.get(`${API_ROUTES.SURF_SPOTS}/${id}`)
    .then((response) => {
      return response.data
    })
  
}

export const getSurfSpotBySlug = async (slug: string | undefined): Promise<Spot> => {
  return axios.get(`${API_ROUTES.SURF_SPOTS_SLUG}/${slug}`)
    .then((response) => {
      return response.data
    })
    .catch((error) => {
      console.error('Failed to fetch spot by slug:', error);
      throw error;
    })
}

export const getSurfSpotClosest = async (lat: number, lng: number): Promise<Spot[]> => {
  return axios.get(`${API_ROUTES.SURF_SPOTS}/find_closest`, {
    params: {
      lat: lat,
      lng: lng
    }
  })
    .then((response) => {
      return response.data
    })
  
}

export const getSurfSpotsGeoJson = async (): Promise<GeoJSON> => {
  const response = await axios.get(API_ROUTES.SURF_SPOTS_GEOJSON);
  return response.data;
}

export const getGeoJsonLocations = (): Promise<GeoJSON> => {
  return axios.get(API_ROUTES.LOCATIONS_GEOJSON).then((response) => {
    return response.data;
  })
}

export const getLocations = (params?: QueryParams): Promise<ApiResponse<Buoy[]>> => {
  return axios.get(API_ROUTES.LOCATIONS, {
    params: params
  }).then((response) => {
    const successResponse: ApiResponse<Buoy[]> = {
      status: 'success' as const,
      data: response.data,
      timestamp: new Date().toISOString()
    };
    return successResponse;
  }).catch((error) => {
    const errorResponse: ApiResponse<Buoy[]> = {
      status: 'error' as const,
      data: null,
      timestamp: new Date().toISOString(),
      error: {
        code: error.code || 'UNKNOWN_ERROR',
        message: error.message || 'An unknown error occurred'
      }
    };
    return errorResponse;
  });
}

export const getLocation = (id: string | undefined): Promise<BuoyLocation> => {
  return axios.get(`${API_ROUTES.LOCATIONS}/${id}`).then((response) => {
    return response.data;
  })
}

export const getLocationBuoyNearby = (lng: number, lat: number): Promise<BuoyNearestType[]> => {
  return axios.get(`${API_ROUTES.LOCATIONS}/find_closest`, {
    params: {
      lng: lng,
      lat: lat
    }
  }).then((response) =>{
    return response.data;
  }).catch((error) => {
    console.error('Failed to fetch nearby buoys:', error);
    // Return empty array on error to prevent component from breaking
    return [];
  })
}

export const getLatestObservation = (id: string): Promise<BuoyLocationLatestObservation[]> => {
  return axios.get(`${API_ROUTES.LOCATIONS}/${id}/latest-observation`).then((response) => {
    return response.data;
  })
}

export const getBatchForecast = async (params: BatchForecastParams): Promise<BatchForecastResponse> => {
  return axios.post(`${API_ROUTES.BATCH_FORECAST}`, params).then((response) => {
    return response.data;
  }).catch((error) => {
    console.error('Failed to fetch batch forecast:', error);
    return { buoys: [], spots: [] };
  });
}

/** Buoy climatology by station id: monthly wave and water averages from NDBC history */
export const getClimatology = (): Promise<ClimatologyMap> => {
  return axios.get(API_ROUTES.LOCATIONS_CLIMATOLOGY).then((response) => {
    return response.data.buoys;
  })
}

/** A buoy from /locations/geojson, shaped for the shared page-text helpers */
export interface BuoyPoint {
  location_id: string;
  name: string;
  latitude: number;
  longitude: number;
}

/** Same mapping the static build applies to /locations/geojson */
export const toBuoyPoints = (geoJson: GeoJSON): BuoyPoint[] =>
  geoJson.features.map(({ geometry, properties }) => ({
    ...properties,
    location_id: String(properties.id),
    latitude: Number(geometry.coordinates[1]),
    longitude: Number(geometry.coordinates[0]),
  }))

/** A spot from /spots/geojson, shaped for the shared region helpers */
export interface SpotPoint {
  id: number;
  name: string;
  slug?: string;
  subregion_name?: string;
  forecast?: 'full' | 'partial' | null;
  latitude: number;
  longitude: number;
}

/** Same mapping the static build applies to /spots/geojson */
export const toSpotPoints = (geoJson: GeoJSON): SpotPoint[] =>
  geoJson.features.map(({ geometry, properties }) => ({
    ...(properties as unknown as SpotPoint),
    latitude: Number(geometry.coordinates[1]),
    longitude: Number(geometry.coordinates[0]),
  }))
