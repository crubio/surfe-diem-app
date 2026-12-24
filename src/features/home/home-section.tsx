import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';

/** Homepage section: heading on the page background, no box around it. */
export const HomeSection = ({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) => (
  <Box component="section" sx={{ mb: { xs: 4, sm: 5 } }}>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1.5, mb: 1.5 }}>
      <Typography component="h2" sx={{ fontFamily: 'fontFamilyDisplay', fontWeight: 700, fontSize: '1.5rem', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
        {title}
      </Typography>
      {subtitle && <Typography color="text.secondary" sx={{ fontSize: '0.875rem' }}>{subtitle}</Typography>}
    </Box>
    {children}
  </Box>
);
