import { describe, it, expect } from 'vitest';
import { spotBody, buoyBody, spotsIndexBody, homeBody, regionBody, buoysIndexBody, escapeHtml } from '../../../prerender-content.js';
import { groupRegions, buoyRegions } from '../seo-meta.js';

const spot = (id, name, latitude, longitude, extra = {}) => ({
  id, name, slug: name.toLowerCase().replace(/\W+/g, '-'), subregion_name: 'Santa Cruz',
  timezone: 'America/Los_Angeles', latitude, longitude, forecast: 'full', ...extra,
});
const spots = [
  spot(1, 'Steamer Lane', 36.951, -122.026),
  spot(2, 'Cowells', 36.962, -122.022),
  spot(3, 'Pleasure Point', 36.958, -121.97, { name: 'Pleasure Point & Co' }),
  spot(4, 'Malibu', 34.03, -118.68), // too far for Santa Cruz
];
const buoys = [
  { location_id: '46284', name: 'Station 46284  - Monterey Canyon Outer (285)', latitude: 36.77, longitude: -121.95 },
];

const region = groupRegions(spots)[0];
const forecastDay = (date) => ({ date, wave_height_min_m: 1.5, wave_height_max_m: 2.1 });

describe('region and buoy index bodies', () => {
  const now = new Date('2026-12-19T20:00:00Z');
  const regions = groupRegions(spots);

  it('region spot list wraps next-day waves in volatile markers and omits them when no day is left', () => {
    const forecasts = { 'steamer-lane': { days: [forecastDay('2026-12-18'), forecastDay('2026-12-19')] }, cowells: { days: [forecastDay('2026-12-18')] } };
    const html = regionBody(region, { regions, buoys, forecasts, now });
    expect(html).toContain('<!--sd:volatile-->Sat 5–7 ft (1.5–2.1 m)<!--/sd:volatile-->');
    expect(html.match(/<!--sd:volatile-->/g)).toHaveLength(1);
    expect(regionBody(region, { regions, buoys, now })).not.toContain('sd:volatile');
  });

  it('omits the season and nearby sections without data', () => {
    const html = regionBody(region, { regions, buoys, now });
    expect(html).not.toContain('Surf season');
    expect(html).not.toContain('Nearby regions');
  });

  it('buoy index lists only regions that have assigned buoys', () => {
    const assignments = buoyRegions(buoys, spots);
    const html = buoysIndexBody({ regions: groupRegions([...spots, spot(5, 'Far', 10, -150, { subregion_name: 'Nowhere' })]), buoys, assignments });
    expect(html).toContain('<a href="/spots/santa-cruz">Santa Cruz</a>');
    expect(html).toContain('<a href="/location/46284">');
    expect(html).not.toContain('Nowhere');
  });
});

describe('prerendered bodies', () => {
  it('spot page: heading, coverage text, buoys and nearby spots as links', () => {
    const html = spotBody(spots[0], spots, buoys);
    expect(html).toContain('<h1>Steamer Lane</h1>');
    expect(html).toContain('Hourly forecast of swell height');
    expect(html).toContain('<a href="/location/46284">Buoy 46284 – Monterey Canyon Outer</a>');
    expect(html).toContain('<a href="/spot/cowells">Cowells</a>');
    expect(html).not.toContain('Steamer Lane</a>'); // not linked to itself
    expect(html).not.toContain('Malibu');
    expect(html).toContain('Pleasure Point &amp; Co'); // escaped
    expect(html).toContain('&lt;1 mi');
  });

  it('spot without NWS coverage says so', () => {
    const html = spotBody({ ...spots[0], forecast: null }, spots, buoys);
    expect(html).toContain('No National Weather Service wave forecast covers this spot.');
  });

  it('buoy page: label, NDBC link and nearby spots', () => {
    const html = buoyBody({ ...buoys[0], description: 'Waverider Buoy', url: 'https://www.ndbc.noaa.gov/station_page.php?station=46284' }, spots);
    expect(html).toContain('<h1>Buoy 46284 – Monterey Canyon Outer</h1>');
    expect(html).toContain('href="https://www.ndbc.noaa.gov/station_page.php?station=46284"');
    expect(html).toContain('<a href="/spot/steamer-lane">Steamer Lane</a>');
  });

  it('buoy far from any spot gets no nearby section', () => {
    expect(buoyBody({ location_id: '46246', name: 'Ocean Station PAPA', latitude: 50, longitude: -145 }, spots)).not.toContain('<section>');
  });

  it('spots index groups links by region', () => {
    const html = spotsIndexBody(spots);
    expect(html).toContain('<h2><a href="/spots/santa-cruz">Santa Cruz</a></h2>');
    expect(html.match(/<a href="\/spot\//g)).toHaveLength(4);
  });

  it('lists only the featured spots present in the data, and no list when there are none', () => {
    const html = homeBody([
      spot(1, 'Mokuleia', 21.6, -158.1, { slug: 'mokuleia' }),
      spot(2, 'Steamer Lane', 36.9, -122.0), // not featured
    ]);
    expect(html).toContain('<a href="/spot/mokuleia">Mokuleia</a>');
    expect(html).not.toContain('Steamer Lane');
    expect(homeBody([spot(2, 'Steamer Lane', 36.9, -122.0)])).not.toContain('Popular surf spots');
  });

  it('escapes HTML', () => {
    expect(escapeHtml('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  });

  describe('data-built sections', () => {
    const now = new Date('2026-12-19T20:00:00Z'); // Dec 19 in Los Angeles
    const day = (date) => ({
      date, wave_height_min_m: 1.5, wave_height_max_m: 2.1, wave_period_s: 12, swell_height_m: 2.4,
      swell_period_s: 13, swell_direction_deg: 315, wind_speed_max_kmh: 26, wind_direction_deg: 90,
    });
    const forecasts = { 'steamer-lane': { issued_at: '2026-12-19T15:00:00Z', days: [day('2026-12-18'), day('2026-12-19'), day('2026-12-20')] } };
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1, wvht_mean_m: 1 + (i % 6) / 4, wvht_p90_m: 2, dpd_mean_s: 12, wtmp_mean_c: 12, mwd_mode: 'NW', n: 100,
    }));
    const climatology = { 46284: { years_with_data: [2020, 2021, 2022], months } };

    it('forecast section is volatile and drops days before the spot-local date', () => {
      const html = spotBody(spots[0], spots, buoys, { forecasts, now });
      const section = html.slice(html.indexOf('<!--sd:volatile-->'), html.indexOf('<!--/sd:volatile-->'));
      expect(section).toContain('Surf forecast, issued Dec 19, 2026');
      expect(section).toContain('Sat, Dec 19');
      expect(section).toContain('Sun, Dec 20');
      expect(section).not.toContain('Dec 18');
      expect(section).toContain('5–7 ft (1.5–2.1 m) at 12 s');
      expect(section).toContain('8 ft (2.4 m) at 13 s from the NW');
      expect(section).toContain('up to 16 mph (26 km/h) from the E');
    });

    it('never gives the swell the dominant wave period', () => {
      const noSwellPeriod = { 'steamer-lane': { days: [{ ...day('2026-12-19'), swell_period_s: null }] } };
      const html = spotBody(spots[0], spots, buoys, { forecasts: noSwellPeriod, now });
      expect(html).toContain('<td>8 ft (2.4 m) from the NW</td>');
    });

    it('omits the forecast section when no day remains', () => {
      const html = spotBody(spots[0], spots, buoys, { forecasts, now: new Date('2026-12-25T20:00:00Z') });
      expect(html).not.toContain('sd:volatile');
    });

    it('season section needs climatology', () => {
      expect(spotBody(spots[0], spots, buoys, { now })).not.toContain('Surf season');
      expect(spotBody(spots[0], spots, buoys, { climatology, now })).toContain('Surf season');
    });

    it('buoy monthly table needs enough months', () => {
      expect(buoyBody(buoys[0], spots, { climatology })).toContain('<h2>Monthly averages</h2>');
      const few = { 46284: { years_with_data: [2020], months: months.slice(0, 3) } };
      expect(buoyBody(buoys[0], spots, { climatology: few })).not.toContain('Monthly averages');
      expect(buoyBody(buoys[0], spots)).not.toContain('Monthly averages');
    });
  });
});
