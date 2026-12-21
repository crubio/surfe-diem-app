import { Box, Tooltip, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { MetricTileSkeleton } from './metric-tile-skeleton';

export interface MetricTileProps {
  label: string;
  value: string | null | undefined;
  isLoading: boolean;
  /** While loading, reserve the footnote space this tile usually has once loaded */
  reserveSub?: boolean;
  bgColor: string;
  textTertiary: string;
  accentColor: string;
  tooltip?: string;
  /** Custom info control (e.g. a click-to-open explainer); replaces the tooltip icon */
  info?: ReactNode;
  sub?: string;
  textSecondary?: string;
}

export const MetricTile = (props: MetricTileProps) =>
  props.isLoading ? <MetricTileSkeleton bgColor={props.bgColor} reserveSub={props.reserveSub} /> : <MetricTileLoaded {...props} />;

const MetricTileLoaded = ({
  label,
  value,
  bgColor,
  textTertiary,
  accentColor,
  tooltip,
  info,
  sub,
  textSecondary,
}: MetricTileProps) => (
  <Box
    sx={{
      flex: 1,
      minWidth: { xs: '40%', sm: 0 },
      px: 2.5,
      py: 2,
      borderRadius: '12px',
      backgroundColor: bgColor,
    }}
  >
      <>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75 }}>
          <Typography
            sx={{
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'none',
              color: textTertiary,
            }}
          >
            {label}
          </Typography>
          {info ?? (tooltip && (
            <Tooltip title={tooltip} placement="bottom" arrow>
              <Box component="span" role="img" tabIndex={0} aria-label="More info" sx={{ display: 'inline-flex', cursor: 'help' }}>
                <InfoOutlinedIcon sx={{ fontSize: '0.8rem', color: textTertiary }} />
              </Box>
            </Tooltip>
          ))}
        </Box>
        <Typography
          sx={{
            fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
            fontWeight: 700,
            fontSize: '2rem',
            letterSpacing: '-0.03em',
            lineHeight: 1,
            color: value ? accentColor : textTertiary,
          }}
        >
          {value ?? '—'}
        </Typography>
        {sub && textSecondary && (
          <Typography sx={{ fontSize: '0.75rem', color: textSecondary, mt: 0.5 }}>
            {sub}
          </Typography>
        )}
      </>
  </Box>
);
