import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { API_URL } from 'config';
import { API_ROUTES } from 'utils/routing';
import { ASK_BUILD_ENABLED } from './ask-config';

export const ASK_STATUS_QUERY_KEY = ['ask-status'];
export const ASK_STATUS_STORAGE_KEY = 'ask-enabled'; // value: 'true' | 'false'
export const ASK_STATUS_INTERVAL_MS = 5 * 60 * 1000;

/** Until this time (ms epoch) every status fetch bypasses the HTTP cache; set by a 503 re-check, matching the endpoint's 60 s max-age. */
let bypassCacheUntil = 0;
/** Bumped by each 503 re-check; a check that started before it is stale and its result is dropped. */
let recheckEpoch = 0;

const readCached = (): boolean => {
  try {
    return localStorage.getItem(ASK_STATUS_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

const writeCached = (enabled: boolean) => {
  try {
    localStorage.setItem(ASK_STATUS_STORAGE_KEY, String(enabled));
  } catch {
    /* storage unavailable: the next visit starts with the plain hero */
  }
};

/**
 * GET /ask/status. A failed or non-2xx check keeps the previous known value (false when there is
 * none); only a successful response updates the cache.
 */
const fetchAskStatus = async (): Promise<boolean> => {
  const epoch = recheckEpoch;
  try {
    const res = await fetch(`${API_URL ?? ''}${API_ROUTES.ASK_STATUS}`, bypassCacheUntil > Date.now() ? { cache: 'no-store' } : undefined);
    if (res.ok) {
      const enabled = (await res.json())?.enabled === true;
      if (epoch !== recheckEpoch) return readCached();
      writeCached(enabled);
      return enabled;
    }
  } catch {
    /* fall through to the previous value */
  }
  return readCached();
};

export interface UseAskStatusResult {
  /** True only when the build flag is on and the API reports Ask enabled. */
  enabled: boolean;
  /** After a 503: marks Ask off at once, then re-checks bypassing the HTTP cache (the endpoint is cached for 60 s). */
  recheck: () => void;
}

/**
 * Whether Ask is switched on. Starts from the last value saved in localStorage (false on a first
 * visit) so the first render needs no flicker, then re-checks on mount, every 5 minutes and when
 * the window regains focus. With the build flag off it never calls the API.
 */
export const useAskStatus = (): UseAskStatusResult => {
  const queryClient = useQueryClient();
  const { data } = useQuery<boolean>({
    queryKey: ASK_STATUS_QUERY_KEY,
    queryFn: fetchAskStatus,
    enabled: ASK_BUILD_ENABLED,
    initialData: ASK_BUILD_ENABLED ? readCached : undefined,
    initialDataUpdatedAt: 0,
    staleTime: 0,
    refetchInterval: ASK_STATUS_INTERVAL_MS,
    refetchOnWindowFocus: 'always',
    retry: false,
  });

  const recheck = useCallback(() => {
    if (!ASK_BUILD_ENABLED) return;
    queryClient.setQueryData(ASK_STATUS_QUERY_KEY, false);
    writeCached(false);
    recheckEpoch += 1;
    bypassCacheUntil = Date.now() + 60_000;
    void fetchAskStatus().then((enabled) => queryClient.setQueryData(ASK_STATUS_QUERY_KEY, enabled));
  }, [queryClient]);

  return { enabled: ASK_BUILD_ENABLED && data === true, recheck };
};
