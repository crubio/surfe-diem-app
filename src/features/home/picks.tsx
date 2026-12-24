import { Box, Skeleton, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Rating } from 'components/common/rating';
import { SwellReading } from 'components/common/swell-reading';
import type { CurrentConditions } from 'types';
import type { ConditionResult } from 'utils/conditions';
import { spotDetails } from 'utils/lineup';
import type { Pick } from 'utils/picks';
import { goToSpotPage } from 'utils/routing';

const gridSx = { display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(min(17rem, 100%), 1fr))' } as const;
const cardSx = {
  boxSizing: 'border-box',
  minHeight: '10.5rem',
  display: 'flex',
  flexDirection: 'column',
  gap: 1,
  p: 2.5,
  borderRadius: '16px',
  border: 1,
  borderColor: 'divider',
  bgcolor: 'background.paper',
} as const;

interface PicksProps {
  picks: Pick<ConditionResult>[];
  conditionsFor: (spotId: number) => CurrentConditions | undefined;
}

/** Recommended spots, one card per spot. The first is the best one and is outlined, like the lineup's best. */
export const Picks = ({ picks, conditionsFor }: PicksProps) => (
  <Box component="ul" role="list" sx={{ ...gridSx, listStyle: 'none', m: 0, p: 0 }}>
    {picks.map(({ spot, title }, index) => {
      const { reading, score, detail } = spotDetails(conditionsFor(spot.spotId));
      return (
        <Box component="li" key={spot.spotId} sx={{ display: 'flex' }}>
          <Box
            component={RouterLink}
            to={goToSpotPage(spot.spotId, spot.slug)}
            sx={{
              ...cardSx,
              flex: 1,
              ...(index === 0 && { borderColor: 'primary.main' }),
              color: 'text.primary',
              textDecoration: 'none',
              transition: 'border-color 0.15s ease',
              '&:hover': { borderColor: 'primary.main' },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '2px' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1.5 }}>
              <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: 'primary.main' }}>{title}</Typography>
              {score && <Rating score={score} />}
            </Box>
            <Typography component="h3" sx={{ fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.25 }}>{spot.spot}</Typography>
            <Box sx={{ mt: 'auto' }}>
              {reading ? <SwellReading reading={reading} large /> : <Typography color="text.secondary">No reading right now</Typography>}
            </Box>
            <Typography color="text.secondary" sx={{ fontSize: '0.875rem' }}>{detail}</Typography>
          </Box>
        </Box>
      );
    })}
  </Box>
);

export const PicksSkeleton = () => (
  <Box aria-hidden="true" sx={gridSx}>
    {[0, 1, 2].map((key) => (
      <Box key={key} sx={cardSx}>
        <Skeleton variant="rounded" width="45%" height="1.25rem" />
        <Skeleton variant="rounded" width="60%" height="1.5rem" />
        <Skeleton variant="rounded" width="75%" height="2.5rem" sx={{ mt: 'auto' }} />
        <Skeleton variant="rounded" width="35%" height="1.25rem" />
      </Box>
    ))}
  </Box>
);
