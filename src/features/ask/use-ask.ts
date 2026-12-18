import { useCallback, useEffect, useRef, useState } from 'react';
import { API_URL } from 'config';
import { API_ROUTES } from 'utils/routing';
import { parseSSE } from './sse';
import { AskError, AskPhase, AskSources, EMPTY_SOURCES } from './types';

export interface UseAskResult {
  phase: AskPhase;
  steps: string[];
  /** Cleared by a `reset` event. */
  answer: string;
  sources: AskSources;
  toolsUsed: string[];
  /** Server cut the answer short; still a successful `done`. */
  truncated: boolean;
  error: AskError | null;
  question: string;
  ask: (question: string) => Promise<void>;
  stop: () => void;
  reset: () => void;
}

const ASK_URL = `${API_URL ?? ''}${API_ROUTES.ASK}`;

/** Maps an `error` event's code to a UI kind; unknown codes ask the user to rephrase. */
const kindForErrorEvent = (code: string): AskError['kind'] =>
  /unavailable|busy|overload|timeout|upstream/i.test(code) ? 'busy' : 'rephrase';

/** Parses an event's data; returns null unless it is a JSON object (anything else is a protocol error). */
const parseJSON = (raw: string): Record<string, any> | null => {
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
};

/**
 * Streams an answer from POST /ask. Aborts on stop(), on a new ask() and on unmount.
 * Phase goes idle -> thinking -> streaming (first text event) -> done, or -> error; stop() ends in 'stopped'.
 */
export function useAsk(): UseAskResult {
  const [phase, setPhase] = useState<AskPhase>('idle');
  const [steps, setSteps] = useState<string[]>([]);
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<AskSources>(EMPTY_SOURCES);
  const [toolsUsed, setToolsUsed] = useState<string[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [error, setError] = useState<AskError | null>(null);
  const [question, setQuestion] = useState('');
  const controllerRef = useRef<AbortController | null>(null);

  const clear = () => {
    setSteps([]);
    setAnswer('');
    setSources(EMPTY_SOURCES);
    setToolsUsed([]);
    setTruncated(false);
    setError(null);
  };

  const abort = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  };

  const stop = useCallback(() => {
    abort();
    setPhase((p) => (p === 'thinking' || p === 'streaming' ? 'stopped' : p));
  }, []);

  const reset = useCallback(() => {
    abort();
    clear();
    setQuestion('');
    setPhase('idle');
  }, []);

  useEffect(() => () => abort(), []);

  const ask = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    clear();
    setQuestion(trimmed);
    setPhase('thinking');

    const fail = (err: AskError) => {
      setError(err);
      setPhase('error');
    };

    try {
      const res = await fetch(ASK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ question: trimmed }),
        signal: controller.signal,
      });
      if (res.status === 429) {
        const secs = parseInt(res.headers.get('Retry-After') ?? '', 10);
        return fail({ kind: 'rate_limited', retryAfter: Number.isFinite(secs) && secs > 0 ? secs : 30 });
      }
      if (res.status === 503) return fail({ kind: 'offline' });
      if (!res.ok || !res.body) return fail({ kind: 'network' });

      let finished = false;
      for await (const { event, data } of parseSSE(res.body)) {
        if (controller.signal.aborted) return;
        const payload = parseJSON(data);
        if (!payload) continue;
        switch (event) {
          case 'status':
            if (payload.label) setSteps((s) => [...s, String(payload.label)]);
            break;
          case 'text':
            setAnswer((a) => a + (payload.text ?? ''));
            setPhase('streaming');
            break;
          case 'reset':
            setAnswer('');
            break;
          case 'sources':
            setSources({
              spots: payload.spots ?? [],
              buoys: payload.buoys ?? [],
              cams: payload.cams ?? [],
            });
            break;
          case 'done':
            setToolsUsed(payload.tools_used ?? []);
            setTruncated(Boolean(payload.truncated));
            setPhase('done');
            finished = true;
            break;
          case 'error':
            return fail({
              kind: kindForErrorEvent(String(payload.error ?? '')),
              detail: payload.detail,
            });
        }
      }
      if (!finished && !controller.signal.aborted) fail({ kind: 'network' });
    } catch (e) {
      if (controller.signal.aborted) return;
      fail({ kind: 'network', detail: e instanceof Error ? e.message : undefined });
    }
  }, []);

  return { phase, steps, answer, sources, toolsUsed, truncated, error, question, ask, stop, reset };
}
