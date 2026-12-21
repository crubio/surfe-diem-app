import { Card, CardContent, Box, Skeleton } from '@mui/material';

export interface CardSkeletonProps {
  /** Extra text rows below the headline, e.g. 2 for height line + wind line */
  rows?: number;
  inverted?: boolean;
}

/**
 * Placeholder for DashboardCard: same Card/CardContent shell (height, shadow, padding),
 * with bars matching the title (h6), name (2rem) and detail rows.
 */
export const CardSkeleton = ({ rows = 2, inverted = false }: CardSkeletonProps) => (
  <Card
    aria-hidden="true"
    sx={{
      height: '100%',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      ...(inverted ? { background: (theme) => `linear-gradient(155deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)` } : { bgcolor: 'background.paper' }),
    }}
  >
    <CardContent>
      {/* title row: h6 (32px line) + gutterBottom (~7px), mb 1 */}
      <Box sx={{ mb: 1, height: 39 }}>
        <Skeleton variant="rounded" width="50%" height={20} sx={{ mt: '6px', bgcolor: inverted ? 'rgba(255,255,255,0.25)' : undefined }} />
      </Box>
      {/* name: 2rem h5 (~43px line), mb 1 */}
      <Box sx={{ mb: 1, height: 43 }}>
        <Skeleton variant="rounded" width="70%" height={32} sx={{ bgcolor: inverted ? 'rgba(255,255,255,0.25)' : undefined }} />
      </Box>
      {Array.from({ length: rows }).map((_, i) => (
        <Box key={i} sx={{ mb: 1, height: 24 }}>
          <Skeleton variant="rounded" width={i === 0 ? '55%' : '40%'} height={16} sx={{ mt: '4px', bgcolor: inverted ? 'rgba(255,255,255,0.25)' : undefined }} />
        </Box>
      ))}
    </CardContent>
  </Card>
);
