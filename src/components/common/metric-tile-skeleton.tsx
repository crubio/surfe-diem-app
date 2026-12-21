import { Box, Skeleton } from '@mui/material';

export interface MetricTileSkeletonProps {
  bgColor: string;
  /** Reserve the footnote line(s) some tiles show under the value (e.g. "measured at buoy") */
  reserveSub?: boolean;
}

/**
 * Loading placeholder with the same outer box as MetricTile (flex, padding, radius)
 * and bars sized to its label (0.75rem line) and value (2rem, line-height 1) rows,
 * so the tile doesn't change height when its data arrives.
 */
export const MetricTileSkeleton = ({ bgColor, reserveSub = false }: MetricTileSkeletonProps) => (
  <Box
    aria-hidden="true"
    sx={{
      flex: 1,
      minWidth: { xs: '40%', sm: 0 },
      px: 2.5,
      py: 2,
      borderRadius: '12px',
      backgroundColor: bgColor,
    }}
  >
    <Box sx={{ height: 18, mb: 0.75, display: 'flex', alignItems: 'center' }}>
      <Skeleton variant="rounded" width="45%" height={12} />
    </Box>
    <Skeleton variant="rounded" width="60%" height={32} />
    {reserveSub && <Skeleton variant="rounded" width="85%" sx={{ mt: 0.5, height: { xs: 36, md: 30 } }} />}
  </Box>
);
