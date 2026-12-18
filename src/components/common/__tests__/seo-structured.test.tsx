import { describe, it, expect } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import SEO from '../seo';
import { SurfSpotStructuredData, BuoyStructuredData } from '../structured-data';

const wrap = (ui: React.ReactNode) => render(<HelmetProvider>{ui}</HelmetProvider>);
const ld = () => Array.from(document.head.querySelectorAll('script[type="application/ld+json"]'));

describe('SEO noindex', () => {
  const meta = { path: 'about', title: 'T', description: 'D' };
  it('adds robots noindex when asked', async () => {
    wrap(<SEO {...meta} noindex />);
    await waitFor(() => expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow'));
  });
  it('omits robots by default', async () => {
    wrap(<SEO {...meta} />);
    await waitFor(() => expect(document.title).toBe('T'));
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });
});

describe('structured data', () => {
  it('renders Place and BreadcrumbList for a spot', async () => {
    wrap(<SurfSpotStructuredData spot={{ id: 1, name: 'Spot', slug: 'spot', latitude: 1, longitude: 2, subregion_name: 'Sub', timezone: 'UTC' } as never} />);
    await waitFor(() => expect(ld()).toHaveLength(2));
    const types = ld().map((s) => JSON.parse(s.textContent!)['@type']);
    expect(types).toContain('BreadcrumbList');
  });
  it('renders Place and BreadcrumbList for a buoy', async () => {
    wrap(<BuoyStructuredData buoy={{ location_id: '46026', name: 'SF', description: 'd', location: 'x (37 N 122 W)', url: 'http://x', latitude: 37, longitude: -122 } as never} />);
    await waitFor(() => expect(ld()).toHaveLength(2));
  });
});
