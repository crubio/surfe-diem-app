import { Box, Paper, Skeleton } from '@mui/material';

export interface ChartSkeletonProps {
  /** Plot height in px; pass the same height the chart uses */
  height?: number;
}

/** Placeholder for a chart in a Paper (same p: 3.5 shell as the chart cards): legend row + plot area. */
export const ChartSkeleton = ({ height = 280 }: ChartSkeletonProps) => (
  <Paper aria-hidden="true" sx={{ p: 3.5 }}>
    <Skeleton variant="rounded" width="55%" height={24} sx={{ mb: 1.5 }} />
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, height: 24 }}>
      <Skeleton variant="rounded" width={110} height={14} />
      <Skeleton variant="rounded" width={90} height={14} />
    </Box>
    <Skeleton variant="rounded" width="100%" height={height} />
  </Paper>
);
