import { useMemo } from 'react';
import { Box, Divider, Paper, Typography, useTheme } from '@mui/material';
import { useColorMode } from 'providers/theme-provider';
import { colorTokens } from 'config/theme';
import {
  SEASON_TEXT,
  buoyLabel,
  climatologyBuoy,
  nearestTo,
  seasonSentences,
  seasonSummary,
  spotIntroSentences,
} from 'config/seo-meta';
import { useAllBuoys, useClimatology } from 'hooks';

interface SpotAboutProps {
  spot: { name: string; subregion_name?: string | null; latitude: number; longitude: number };
}

/**
 * Intro and surf season text built from the buoy list and climatology.
 * prerender-content.js renders the same text from the same config/seo-meta
 * helpers. A part with no data (loading, errored, no buoy in range) is skipped.
 */
export const SpotAbout = ({ spot }: SpotAboutProps) => {
  const theme = useTheme();
  const { mode } = useColorMode();
  const tokens = colorTokens[mode];
  const { data: buoys } = useAllBuoys();
  const { data: climatology } = useClimatology();

  const { intro, season } = useMemo(() => {
    if (!buoys) return { intro: '', season: null };
    const { latitude, longitude } = spot;
    const [nearest] = nearestTo(buoys, latitude, longitude, { limit: 1, keyOf: (b) => b.location_id });
    const climate = climatologyBuoy(buoys, latitude, longitude, climatology);
    const summary = climate ? seasonSummary(climate.months) : null;
    return {
      intro: spotIntroSentences(spot, nearest).join(' '),
      season:
        climate && summary
          ? seasonSentences(summary, {
              label: buoyLabel(climate),
              distance: climate.distance,
              years: climate.years,
              sameAsNearest: climate.location_id === nearest?.location_id,
            }).join(' ')
          : null,
    };
  }, [spot, buoys, climatology]);

  // The intro names the nearest buoy, so wait for the buoy list instead of
  // showing a version without it
  if (!buoys) return null;

  return (
    <Paper sx={{ p: 3.5 }}>
      <Typography sx={{ fontSize: '0.875rem', color: theme.palette.text.secondary }}>{intro}</Typography>
      {season && (
        <Box sx={{ mt: 2.5 }}>
          <Typography
            component="h2"
            sx={{
              fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
              fontWeight: 700,
              fontSize: '1.125rem',
              letterSpacing: '-0.02em',
            }}
          >
            {SEASON_TEXT.spotTitle}
          </Typography>
          <Divider sx={{ my: 1.5, borderColor: tokens.rule }} />
          <Typography sx={{ fontSize: '0.875rem', color: theme.palette.text.secondary }}>{season}</Typography>
        </Box>
      )}
    </Paper>
  );
};
