import { Box, Paper, Skeleton } from '@mui/material';

/**
 * Generic page-shaped placeholder (title block + a few content blocks). Used where a
 * whole route is loading and there is no saved prerendered HTML to show instead.
 */
export const PageSkeleton = () => (
  <Box aria-hidden="true" sx={{ minHeight: '100vh', px: { xs: 1, md: 3 }, py: 3 }}>
    <Skeleton variant="text" sx={{ fontSize: '2.5rem' }} width="40%" />
    <Skeleton variant="text" sx={{ fontSize: '1rem', mb: 3 }} width="65%" />
    {[200, 160, 160].map((height, i) => (
      <Paper key={i} sx={{ p: 3.5, mb: 2 }}>
        <Skeleton variant="rounded" width="30%" height={20} sx={{ mb: 2 }} />
        <Skeleton variant="rounded" width="100%" height={height - 76} />
      </Paper>
    ))}
  </Box>
);
