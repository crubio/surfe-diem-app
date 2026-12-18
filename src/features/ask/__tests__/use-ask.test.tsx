import { act, renderHook, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { useAsk } from '../use-ask';
import { sse, streamOf } from './helpers';

const okResponse = (chunks: string[]) => new Response(streamOf(chunks), { status: 200 });

const mockFetch = (impl: (...args: any[]) => Promise<Response>) => {
  const fn = vi.fn(impl);
  vi.stubGlobal('fetch', fn);
  return fn;
};

afterEach(() => vi.unstubAllGlobals());

describe('useAsk', () => {
  it('goes thinking -> streaming -> done with sources and reset', async () => {
    const sources = {
      spots: [{ id: 1, slug: 'lane', name: 'Steamer Lane' }],
      buoys: [{ station_id: '46269', name: null }],
      cams: [],
    };
    const fetchFn = mockFetch(async () =>
      okResponse([
        sse('status', { tool: 'find_spot', label: 'Finding the spot', input: {} }),
        sse('text', { text: 'draft ' }),
        sse('reset', {}),
        sse('text', { text: 'Hello ' }),
        sse('text', { text: 'world' }),
        sse('sources', sources),
        sse('done', { tools_used: ['find_spot'], truncated: true }),
      ]),
    );
    const { result } = renderHook(() => useAsk());
    expect(result.current.phase).toBe('idle');
    await act(async () => {
      await result.current.ask('  how is the lane? ');
    });
    expect(result.current.phase).toBe('done');
    expect(result.current.answer).toBe('Hello world');
    expect(result.current.steps).toEqual(['Finding the spot']);
    expect(result.current.sources).toEqual(sources);
    expect(result.current.toolsUsed).toEqual(['find_spot']);
    expect(result.current.truncated).toBe(true);
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ question: 'how is the lane?' });
    expect(fetchFn.mock.calls[0][0]).toMatch(/\/api\/v1\/ask$/);

    act(() => result.current.reset());
    expect(result.current.phase).toBe('idle');
    expect(result.current.answer).toBe('');
  });

  it('maps 429 with Retry-After', async () => {
    mockFetch(async () => new Response('', { status: 429, headers: { 'Retry-After': '42' } }));
    const { result } = renderHook(() => useAsk());
    await act(async () => {
      await result.current.ask('q');
    });
    expect(result.current.phase).toBe('error');
    expect(result.current.error).toEqual({ kind: 'rate_limited', retryAfter: 42 });
  });

  it('maps 503 to offline', async () => {
    mockFetch(async () => new Response('', { status: 503 }));
    const { result } = renderHook(() => useAsk());
    await act(async () => {
      await result.current.ask('q');
    });
    expect(result.current.error?.kind).toBe('offline');
  });

  it('maps an error event to rephrase', async () => {
    mockFetch(async () => okResponse([sse('error', { error: 'refused', detail: 'nope' })]));
    const { result } = renderHook(() => useAsk());
    await act(async () => {
      await result.current.ask('q');
    });
    expect(result.current.phase).toBe('error');
    expect(result.current.error).toEqual({ kind: 'rephrase', detail: 'nope' });
  });

  it('aborts the request on stop() and ends in stopped', async () => {
    let signal!: AbortSignal;
    mockFetch(
      (_url, init) =>
        new Promise<Response>((_res, rej) => {
          signal = init.signal;
          signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')));
        }),
    );
    const { result } = renderHook(() => useAsk());
    act(() => {
      void result.current.ask('q');
    });
    await waitFor(() => expect(signal).toBeDefined());
    act(() => result.current.stop());
    expect(signal.aborted).toBe(true);
    await waitFor(() => expect(result.current.phase).toBe('stopped'));
    expect(result.current.error).toBeNull();
  });

});

