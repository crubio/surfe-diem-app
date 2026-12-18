import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { sse } from './helpers';

vi.mock('../ask-config', () => ({ ASK_BUILD_ENABLED: true }));

import { AskHero, ASK_EXAMPLES, ASK_PLACEHOLDER } from '../ask-hero';
import { ASK_STATUS_STORAGE_KEY } from '../use-ask-status';

const QUESTION = 'Is the swell building at Steamer Lane tomorrow?';

/** A response whose SSE body the test feeds one event at a time. */
const liveStream = () => {
  const enc = new TextEncoder();
  let ctrl!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (c) => (ctrl = c) });
  return {
    response: () => new Response(body, { status: 200 }),
    push: async (event: string, data: unknown) => {
      await act(async () => {
        ctrl.enqueue(enc.encode(sse(event, data)));
        await new Promise((r) => setTimeout(r, 0));
      });
    },
    end: () => act(async () => ctrl.close()),
  };
};

let statusEnabled: boolean;
let askHandler: () => Response;
const gtag = vi.fn();

const renderHero = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AskHero image="x.jpg" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const typeAndSend = (text: string) => {
  const input = screen.getByPlaceholderText(ASK_PLACEHOLDER) as HTMLInputElement;
  input.focus();
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest('form')!);
  return input;
};

const trackedEvents = () => gtag.mock.calls.filter((c) => c[0] === 'event' && c[1] === 'user_interaction').map((c) => c[2]);

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(ASK_STATUS_STORAGE_KEY, 'true');
  statusEnabled = true;
  gtag.mockClear();
  (window as any).gtag = gtag;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      String(url).endsWith('/ask/status') ? new Response(JSON.stringify({ enabled: statusEnabled }), { status: 200 }) : askHandler(),
    ),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  delete (window as any).gtag;
});

describe('home hero, whole flow', () => {
  it('goes from idle through thinking, streaming and done with sources, then New question', async () => {
    const live = liveStream();
    askHandler = live.response;
    renderHero();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("What's the surf like now?");
    const input = typeAndSend(QUESTION);

    // Thinking: the button is Stop, the answer region is busy, the first step is listed.
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument();
    expect(screen.getByText('Thinking…')).toBeInTheDocument();
    await live.push('status', { tool: 'find_spot', label: 'Finding the spot', input: {} });
    await waitFor(() => expect(screen.getByTestId('ask-status')).toHaveTextContent('Finding the spot'));
    const region = document.querySelector('[aria-live="polite"][aria-busy]') as HTMLElement;
    expect(region).toHaveAttribute('aria-busy', 'true');

    // Streaming.
    await live.push('text', { text: 'Building to **4-6 ft**' });
    await waitFor(() => expect(screen.getByTestId('ask-status')).toHaveTextContent('Writing the answer…'));
    expect(screen.queryByText('4-6 ft')).toBeNull();
    expect(screen.queryByRole('button', { name: 'New question' })).toBeNull();
    expect(region).toHaveAttribute('aria-busy', 'true');

    // Done with sources: announcements are released and focus lands on the answer heading.
    await live.push('sources', {
      spots: [{ id: 3, slug: 'steamer-lane', name: 'Steamer Lane' }],
      buoys: [{ station_id: '46042', name: 'Monterey' }],
      cams: [{ slug: 'lane', name: 'Lane', url: 'https://cam.example/lane', spot_slug: 'steamer-lane' }],
    });
    await live.push('done', { tools_used: ['find_spot', 'get_conditions'], truncated: false });
    await live.end();
    await waitFor(() => expect(region).toHaveAttribute('aria-busy', 'false'));
    expect(screen.getByRole('heading', { name: 'Answer' })).toHaveFocus();
    expect(within(region).getByText('4-6 ft').tagName).toBe('STRONG');
    const spot = screen.getByRole('link', { name: 'Steamer Lane spot page' });
    expect(spot).toHaveAttribute('href', '/spot/steamer-lane');
    expect(screen.getByRole('link', { name: 'Monterey' })).toHaveAttribute('href', '/location/46042');
    expect(screen.getByRole('link', { name: 'Lane cam' })).toHaveAttribute('target', '_blank');
    // The h1 stays in the accessibility tree while the answer is open.
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();

    fireEvent.click(spot);
    fireEvent.click(screen.getByRole('link', { name: 'Lane cam' }));

    // New question: input emptied and focused, example chips back.
    fireEvent.click(screen.getByRole('button', { name: 'New question' }));
    expect(input.value).toBe('');
    expect(input).toHaveFocus();
    await waitFor(() => expect(screen.queryByText('4-6 ft')).toBeNull());
    expect(screen.getByRole('button', { name: ASK_EXAMPLES[0] })).toBeInTheDocument();

    // Analytics: outcomes only, never the question text.
    expect(trackedEvents()).toEqual([
      { variation: 'ask', interaction_type: 'ask_submitted', length_bucket: 'medium' },
      { variation: 'ask', interaction_type: 'ask_answered', tool_count: 2, truncated: false },
      { variation: 'ask', interaction_type: 'ask_source_clicked', kind: 'spot' },
      { variation: 'ask', interaction_type: 'ask_source_clicked', kind: 'cam' },
    ]);
    const everything = JSON.stringify(gtag.mock.calls) + (localStorage.getItem('surfe-diem-analytics') ?? '');
    expect(everything).not.toContain('Steamer');
    expect(everything).not.toContain('swell');
    expect(everything).not.toContain('4-6 ft');
  });

  it('on a 503 shows the offline message, re-checks the status and falls back to the plain hero', async () => {
    askHandler = () => new Response('', { status: 503 });
    renderHero();
    statusEnabled = false;
    typeAndSend(QUESTION);
    expect(await screen.findByText('Ask is offline right now')).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem(ASK_STATUS_STORAGE_KEY)).toBe('false'));
    expect(screen.getByText('Ask is offline right now')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Search spots instead' })).toHaveAttribute('href', '/spots');
    fireEvent.click(screen.getByRole('button', { name: 'New question' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Surf spots' })).toBeInTheDocument());
    expect(screen.queryByPlaceholderText(ASK_PLACEHOLDER)).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(trackedEvents()).toContainEqual({ variation: 'ask', interaction_type: 'ask_error', kind: 'offline' });
  });
});

describe('hero height hold', () => {
  const HELD = 512;
  let rectSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    // jsdom has no layout; the hero frame reports HELD px so send() has a height to hold.
    const real = HTMLElement.prototype.getBoundingClientRect;
    rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return this.dataset.testid === 'hero-frame' ? ({ height: HELD, width: 1280, top: 0, left: 0, bottom: HELD, right: 1280, x: 0, y: 0 } as DOMRect) : real.call(this);
    });
  });
  afterEach(() => rectSpy.mockRestore());

  const minHeight = () => getComputedStyle(screen.getByTestId('hero-frame')).minHeight;
  const newQuestion = () => screen.queryByRole('button', { name: 'New question' });

  it('holds the frame height from send, hides New question and streamed text while busy, and releases on done', async () => {
    const live = liveStream();
    askHandler = live.response;
    renderHero();
    expect(minHeight()).not.toBe(`${HELD}px`);
    typeAndSend(QUESTION);
    expect(minHeight()).toBe(`${HELD}px`);
    expect(newQuestion()).toBeNull();
    await live.push('status', { tool: 'get_conditions', label: 'Checking the tides', input: {} });
    await live.push('text', { text: 'Waist high and clean' });
    await waitFor(() => expect(screen.getByTestId('ask-status')).toHaveTextContent('Writing the answer…'));
    expect(screen.queryByText(/Waist high and clean/)).toBeNull();
    expect(newQuestion()).toBeNull();
    expect(minHeight()).toBe(`${HELD}px`);
    await live.push('done', { tools_used: [], truncated: false });
    await live.end();
    await waitFor(() => expect(screen.getByText(/Waist high and clean/)).toBeInTheDocument());
    expect(minHeight()).not.toBe(`${HELD}px`);
    // New question arrives inside the expanding box, together with the answer.
    expect(within(screen.getByTestId('ask-expand')).getByRole('button', { name: 'New question' })).toBeInTheDocument();
  });

});
