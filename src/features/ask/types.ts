/** Lifecycle of one question; 'stopped' is a request the user cancelled (any partial answer is kept). */
export type AskPhase = 'idle' | 'thinking' | 'streaming' | 'done' | 'error' | 'stopped';

export interface AskSources {
  spots: { id: number; slug: string | null; name: string }[];
  buoys: { station_id: string; name: string | null }[];
  cams: { slug: string; name: string; url: string; spot_slug: string | null }[];
}

/**
 * rate_limited: HTTP 429 (retryAfter in seconds); offline: HTTP 503, Ask is switched off;
 * rephrase: the model refused, found nothing or was cut off; busy: temporary upstream trouble;
 * network: the request failed or the stream ended early.
 */
export type AskErrorKind = 'rate_limited' | 'offline' | 'rephrase' | 'busy' | 'network';

export interface AskError {
  kind: AskErrorKind;
  /** Seconds until the next question is allowed (rate_limited only). */
  retryAfter?: number;
  detail?: string;
}

export const EMPTY_SOURCES: AskSources = { spots: [], buoys: [], cams: [] };

/** Max characters in a question; matches the API's body validation. */
export const ASK_MAX_LENGTH = 500;
