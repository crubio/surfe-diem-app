import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { sse, streamOf } from './helpers';

vi.mock('../ask-config', () => ({ ASK_BUILD_ENABLED: true }));

import { AskHero } from '../ask-hero';
import { useAskStatus, ASK_STATUS_STORAGE_KEY } from '../use-ask-status';
import { useAskRequestStore } from '../ask-store';

let client: QueryClient;
const wrapper = ({ children }: { children: React.ReactNode }) => {
  client ??= new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  );
};

/** Routes fetch by URL: status answers with `status`, ask with `askRes`. */
const mockApi = (status: number | boolean | 'fail', askRes?: () => Response) => {
  const fn = vi.fn(async (url: string) => {
    if (String(url).endsWith('/ask/status')) {
      if (status === 'fail') throw new Error('down');
      return new Response(JSON.stringify({ enabled: status }), { status: 200 });
    }
    return askRes ? askRes() : new Response('', { status: 500 });
  });
  vi.stubGlobal('fetch', fn);
  return fn;
};

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  localStorage.clear();
});
afterEach(() => vi.unstubAllGlobals());

describe('useAskStatus', () => {
  it('is false on a first visit and when the check fails', async () => {
    mockApi('fail');
    const { result } = renderHook(() => useAskStatus(), { wrapper });
    expect(result.current.enabled).toBe(false);
    await new Promise((r) => setTimeout(r, 20));
    expect(result.current.enabled).toBe(false);
  });

  it('starts from the cached value, then follows the API and updates the cache', async () => {
    localStorage.setItem(ASK_STATUS_STORAGE_KEY, 'true');
    mockApi(false);
    const { result } = renderHook(() => useAskStatus(), { wrapper });
    expect(result.current.enabled).toBe(true);
    await waitFor(() => expect(result.current.enabled).toBe(false));
    expect(localStorage.getItem(ASK_STATUS_STORAGE_KEY)).toBe('false');
  });

});

describe('AskHero', () => {
  it('shows the Ask form when the status is on', async () => {
    localStorage.setItem(ASK_STATUS_STORAGE_KEY, 'true');
    mockApi(true);
    render(<AskHero image="x.jpg" />, { wrapper });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Free surf reports & forecasts');
    expect(screen.getByPlaceholderText("How's Steamer Lane this evening?")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Best spot near me right now?' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse surf spots' })).toHaveAttribute('href', '/spots');
    expect(screen.getByRole('link', { name: 'Explore the map' })).toHaveAttribute('href', '/map');
  });

  it('shows the plain hero when the status is off', async () => {
    mockApi(false);
    render(<AskHero image="x.jpg" />, { wrapper });
    expect(screen.getByRole('button', { name: 'Surf spots' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explore' })).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("How's Steamer Lane this evening?")).toBeNull();
  });

  it('asks a question handed over by the header search', async () => {
    localStorage.setItem(ASK_STATUS_STORAGE_KEY, 'true');
    mockApi(
      true,
      () => new Response(streamOf([sse('text', { text: 'Clean' }), sse('done', { tools_used: [], truncated: false })]), { status: 200 }),
    );
    render(<AskHero image="x.jpg" />, { wrapper });
    act(() => useAskRequestStore.getState().submit('Is it clean?'));
    await waitFor(() => expect(screen.getByText(/Clean/)).toBeInTheDocument());
    expect((screen.getByPlaceholderText("How's Steamer Lane this evening?") as HTMLInputElement).value).toBe('Is it clean?');
  });

});

