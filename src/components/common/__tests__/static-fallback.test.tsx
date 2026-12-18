import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const getStaticContentFor = vi.fn();
vi.mock('utils/static-content', () => ({ getStaticContentFor: (p: string) => getStaticContentFor(p) }));

import StaticFallback from '../static-fallback';

const renderAt = (path: string) =>
  render(<MemoryRouter initialEntries={[path]}><StaticFallback error={new Error('boom')} /></MemoryRouter>);

describe('StaticFallback', () => {
  beforeEach(() => getStaticContentFor.mockReset());

  it('renders banner and saved html when static content exists', () => {
    getStaticContentFor.mockReturnValue('<h1>Saved Spot</h1>');
    renderAt('/spot/foo');
    expect(getStaticContentFor).toHaveBeenCalledWith('/spot/foo');
    expect(screen.getByText(/Live data is unavailable right now/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Saved Spot' })).toBeInTheDocument();
  });

  it('renders the error page otherwise', () => {
    getStaticContentFor.mockReturnValue(null);
    renderAt('/spot/bar');
    expect(screen.getByText('boom')).toBeInTheDocument();
    expect(screen.queryByText(/Live data is unavailable/)).not.toBeInTheDocument();
  });
});
