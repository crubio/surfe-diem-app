import type { ReactNode } from 'react';
import { Box, Skeleton, Typography, type Theme } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { colorTokens } from 'config/theme';

const shellSx = {
  boxSizing: 'border-box',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  gap: 1,
  p: 2.5,
  borderRadius: '16px',
  border: 1,
  borderColor: 'divider',
  bgcolor: 'background.paper',
  color: 'text.primary',
} as const;

/** The one standout card: solid teal tint and a heavier teal edge. Its accent text needs `featuredAccent` for contrast. */
const featuredSx = {
  border: 2,
  borderColor: 'primary.main',
  bgcolor: (theme: Theme) => colorTokens[theme.palette.mode].bgFeatured,
} as const;

/** Teal that stays readable on the tint: the deep one in light mode, the bright one in dark mode */
export const featuredAccent = (theme: Theme) => (theme.palette.mode === 'dark' ? theme.palette.primary.main : theme.palette.primary.dark);

interface HomeCardProps {
  title: string;
  /** Rating or short label at the top right */
  tag?: ReactNode;
  /** Makes the whole card a link */
  to?: string;
  featured?: boolean;
  children: ReactNode;
}

export const HomeCard = ({ title, tag, to, featured = false, children }: HomeCardProps) => {
  const content = (
    <>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 1.5 }}>
        <Typography component="h3" sx={{ fontSize: featured ? '1rem' : '0.875rem', fontWeight: 600, color: featured ? featuredAccent : 'primary.main' }}>{title}</Typography>
        {tag}
      </Box>
      {children}
    </>
  );
  if (!to) return <Box sx={shellSx}>{content}</Box>;
  return (
    <Box
      component={RouterLink}
      to={to}
      sx={{
        ...shellSx,
        ...(featured && featuredSx),
        textDecoration: 'none',
        transition: 'border-color 0.15s ease',
        '&:hover': { borderColor: featured ? 'primary.dark' : 'primary.main' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '2px' },
      }}
    >
      {content}
    </Box>
  );
};

/** A single big value such as a tide height; "—" when there is none. */
export const CardValue = ({ value }: { value: string | null }) => (
  <Typography
    sx={{
      fontFamily: 'fontFamilyDisplay',
      fontWeight: 700,
      fontSize: '1.75rem',
      letterSpacing: '-0.03em',
      lineHeight: 1,
      color: (theme) => (value ? 'text.primary' : colorTokens[theme.palette.mode].textTertiary),
    }}
  >
    {value ?? '—'}
  </Typography>
);

export const CardNote = ({ children, strong = false }: { children: ReactNode; strong?: boolean }) => (
  <Typography color={strong ? 'text.primary' : 'text.secondary'} sx={{ fontSize: '0.875rem', lineHeight: 1.45 }}>{children}</Typography>
);

export const CardTag = ({ children }: { children: ReactNode }) => (
  <Box component="span" sx={{ flexShrink: 0, fontSize: '0.75rem', fontWeight: 600, color: 'text.secondary' }}>{children}</Box>
);

export const HomeCardSkeleton = ({ rows }: { rows: number }) => (
  <Box aria-hidden="true" sx={shellSx}>
    <Skeleton variant="rounded" width="50%" height="1.25rem" />
    {Array.from({ length: rows }, (_, i) => <Skeleton key={i} variant="rounded" width={i === 0 ? '75%' : '55%'} height={i === 0 ? '1.75rem' : '1.25rem'} />)}
  </Box>
);
