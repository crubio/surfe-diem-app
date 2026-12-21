import { useMemo } from 'react';
import { Divider, Paper, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useTheme } from '@mui/material';
import { useColorMode } from 'providers/theme-provider';
import { colorTokens } from 'config/theme';
import { MONTHLY_COLUMNS, SEASON_MIN_MONTHS, SEASON_TEXT, buoyLabel, monthlyRows, seasonSentences, seasonSummary } from 'config/seo-meta';
import { useClimatology } from 'hooks';

interface BuoyClimateProps {
  buoy: { name?: string | null; location_id: string };
}

/**
 * Season text and monthly averages table for a buoy. prerender-content.js
 * renders the same text and rows from the same config/seo-meta helpers.
 * Renders nothing without enough climatology for this buoy.
 */
export const BuoyClimate = ({ buoy }: BuoyClimateProps) => {
  const theme = useTheme();
  const { mode } = useColorMode();
  const tokens = colorTokens[mode];
  const { data: climatology, isPending } = useClimatology();
  const entry = climatology?.[buoy.location_id];

  const content = useMemo(() => {
    const months = entry?.months;
    if (!months || months.length < SEASON_MIN_MONTHS) return null;
    const years = entry.years_with_data?.length ?? 0;
    return {
      years,
      season: seasonSentences(seasonSummary(months), { label: buoyLabel(buoy), years }).join(' '),
      rows: monthlyRows(months),
    };
  }, [entry, buoy]);

  // Hold the section's space while climatology loads so the sections below don't jump
  if (isPending) {
    return (
      <Paper aria-hidden="true" sx={{ p: 3.5, minHeight: { xs: 740, md: 520 } }}>
        <Skeleton variant="rounded" width="35%" height={24} sx={{ mb: 1.5 }} />
        <Skeleton variant="rounded" width="80%" height={16} sx={{ mb: 3 }} />
        <Skeleton variant="rounded" width="100%" height={300} />
      </Paper>
    );
  }
  if (!content) return null;

  return (
    <Paper sx={{ p: 3.5 }}>
      <Typography
        component="h2"
        sx={{
          fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
          fontWeight: 700,
          fontSize: '1.125rem',
          letterSpacing: '-0.02em',
        }}
      >
        {SEASON_TEXT.buoyTitle}
      </Typography>
      <Divider sx={{ my: 1.5, borderColor: tokens.rule }} />
      {content.season && (
        <Typography sx={{ fontSize: '0.875rem', color: theme.palette.text.secondary, mb: 1 }}>{content.season}</Typography>
      )}
      <Typography sx={{ fontSize: '0.75rem', color: tokens.textTertiary, mb: 2 }}>{SEASON_TEXT.buoyNote(content.years)}</Typography>
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {MONTHLY_COLUMNS.map(([key, heading]) => (
                <TableCell key={key} sx={{ fontWeight: 700, whiteSpace: 'nowrap', borderColor: tokens.rule }}>
                  {heading}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {content.rows.map((row) => (
              <TableRow key={row.month}>
                {MONTHLY_COLUMNS.map(([key]) => (
                  <TableCell key={key} sx={{ whiteSpace: 'nowrap', borderColor: tokens.rule }}>
                    {row[key] ?? '—'}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
};
