import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

vi.mock('../../assets/sd_banner.svg?react', () => ({ default: () => null }));
vi.mock('../ask/ask-config', () => ({ ASK_BUILD_ENABLED: true }));

import SearchAppBar from './index';
import { ASK_STATUS_STORAGE_KEY, useAskRequestStore } from '../ask';

const renderHeader = (path: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <SearchAppBar />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const search = (text: string) => {
  const input = screen.getByRole('textbox', { name: 'search' }) as HTMLInputElement;
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: 'Enter' });
  return input;
};

describe('header search question routing', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(ASK_STATUS_STORAGE_KEY, 'true');
    useAskRequestStore.getState().clear();
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ enabled: true }), { status: 200 })));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('hands a question on the home page to the hero box and clears the field', () => {
    renderHeader('/');
    const input = search('How big is the swell at Steamer Lane?');
    expect(useAskRequestStore.getState().request?.question).toBe('How big is the swell at Steamer Lane?');
    expect(input.value).toBe('');
  });

  it('keeps a place name as a spot search', () => {
    renderHeader('/');
    search('Will Rogers State Beach');
    expect(useAskRequestStore.getState().request).toBeNull();
  });

});
