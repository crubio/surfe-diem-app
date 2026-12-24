import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { FavoritesProvider } from 'providers/favorites-provider';
import type { Buoy, Favorite, Spot } from 'types';
import { FavoritesList } from '../favorites-list';

const getBatchConditions = vi.fn();
vi.mock('@features/conditions', () => ({ getBatchConditions: (ids: number[]) => getBatchConditions(ids) }));
vi.mock('@features/locations/api/locations', () => ({ getBatchForecast: vi.fn().mockResolvedValue({ buoys: [], spots: [] }) }));

vi.stubGlobal('ResizeObserver', class { observe() { /* noop */ } disconnect() { /* noop */ } unobserve() { /* noop */ } });

const spots = [
  { id: 1, name: 'Cowells', slug: 'cowells', subregion_name: 'Santa Cruz' },
  { id: 2, name: 'Steamer Lane', slug: 'steamer-lane', subregion_name: 'Santa Cruz' },
  { id: 3, name: 'Rincon', slug: 'rincon', subregion_name: 'Santa Barbara' },
] as Spot[];
const buoys = [{ location_id: '46042', name: 'Station 46042 - MONTEREY - 27NM WNW of Monterey, CA' }] as Buoy[];
const saved = (...ids: number[]): Favorite[] =>
  ids.map((id) => ({ id: String(id), type: 'spot', name: spots[id - 1].name, addedAt: `2026-01-0${id}T00:00:00Z` }));

const conditions = (spot_id: number, primary_swell_height: number, primary_swell_period: number) => ({
  spot_id, conditions: { primary_swell_height, primary_swell_period, primary_swell_direction: 292, swell_power_source: 'nws', wind_speed: 8 },
});

const setup = (favorites: Favorite[], nearbySpots?: Spot[]) => {
  localStorage.setItem('surfe-diem-favorites', JSON.stringify(favorites));
  const onTrack = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ToastContainer />
        <FavoritesProvider>
          <FavoritesList spots={spots} buoys={buoys} nearbySpots={nearbySpots} onTrack={onTrack} />
        </FavoritesProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
  return { onTrack };
};

const cards = () => within(screen.getByRole('list')).getAllByRole('listitem').map((li) => within(li).getByRole('link').getAttribute('href'));

describe('<FavoritesList />', () => {
  beforeEach(() => {
    localStorage.clear();
    getBatchConditions.mockReset().mockResolvedValue({ results: [conditions(1, 0.3, 6), conditions(2, 1.5, 18), conditions(3, 0.6, 9)], errors: [] });
  });

  it('shows names and links before readings arrive, then names the best spot', async () => {
    setup(saved(1, 2));
    expect(cards()).toEqual(['/spot/cowells', '/spot/steamer-lane']);
    expect(await screen.findByText(/Best right now/)).toHaveTextContent(/Steamer Lane/);
    expect(screen.getByText('18s')).toBeInTheDocument();
  });

  it('says so when a spot has no reading', async () => {
    getBatchConditions.mockResolvedValue({ results: [], errors: [] });
    setup(saved(1));
    expect(await screen.findByText('No reading right now')).toBeInTheDocument();
  });

  it('sorts best first on request and remembers it', async () => {
    setup(saved(1, 2, 3));
    await screen.findByText(/Best right now/);
    expect(cards()[0]).toBe('/spot/cowells');
    fireEvent.click(screen.getByRole('button', { name: 'Best first' }));
    expect(cards()[0]).toBe('/spot/steamer-lane');
    expect(localStorage.getItem('surfe-diem-lineup-sort')).toBe('best');
  });

  it('removes a spot and puts it back in place on Undo', async () => {
    const { onTrack } = setup(saved(1, 2, 3));
    expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit my lineup' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Steamer Lane from my lineup' }));
    expect(cards()).toEqual(['/spot/cowells', '/spot/rincon']);
    expect(onTrack).toHaveBeenCalledWith('lineup_remove', { type: 'spot', id: '2' });
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(cards()).toEqual(['/spot/cowells', '/spot/steamer-lane', '/spot/rincon']);
  });

  it('offers nearby spots when empty and saves one in a tap', () => {
    setup([], spots.slice(0, 2));
    fireEvent.click(screen.getByRole('button', { name: 'Add Cowells to my lineup' }));
    expect(cards()).toEqual(['/spot/cowells']);
    expect(JSON.parse(localStorage.getItem('surfe-diem-favorites')!)[0]).toMatchObject({ id: '1', type: 'spot', name: 'Cowells' });
  });

  it('adds from search, starting empty, and stays open for the next one', async () => {
    setup([]);
    fireEvent.click(screen.getByRole('button', { name: 'Find a spot' }));
    const input = screen.getByLabelText('Search spots and buoys');
    fireEvent.change(input, { target: { value: 'rinc' } });
    fireEvent.click(await screen.findByRole('option', { name: /Rincon/ }));
    fireEvent.change(screen.getByLabelText('Search spots and buoys'), { target: { value: '46042' } });
    fireEvent.click(await screen.findByRole('option', { name: /Monterey, CA/ }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('surfe-diem-favorites')!).map((f: Favorite) => f.id)).toEqual(['3', '46042']));
    // Already saved: no longer offered
    fireEvent.change(screen.getByLabelText('Search spots and buoys'), { target: { value: 'rinc' } });
    expect(await screen.findByText('No spots or buoys match')).toBeInTheDocument();
  });
});
