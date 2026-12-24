import { Box, Typography, useTheme } from '@mui/material';
import { Rating } from 'components/common/rating';
import { SwellReading } from 'components/common/swell-reading';
import type { CurrentConditions } from 'types';
import type { ConditionResult } from 'utils/conditions';
import { spotDetails } from 'utils/lineup';
import { goToSpotPage } from 'utils/routing';
import { CardNote, CardValue, featuredAccent, HomeCard, HomeCardSkeleton } from './home-card';

interface PicksProps {
  isLoading: boolean;
  hasFailed: boolean;
  picks: { title: string; spot: ConditionResult | null | undefined }[];
  conditionsFor: (spotId: number) => CurrentConditions | undefined;
}

/** Recommended spots, one card per category. The first is the best one: wider, tinted and with a larger reading. */
export const Picks = ({ isLoading, hasFailed, picks, conditionsFor }: PicksProps) => {
  const theme = useTheme();
  return (
  <Box
    component="ul"
    role="list"
    sx={{
      listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 2,
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(0, 1.4fr) repeat(2, minmax(0, 1fr))' },
      '& > li:first-of-type': { gridColumn: { sm: '1 / -1', lg: 'auto' } },
    }}
  >
    {picks.map(({ title, spot }, index) => {
      const featured = index === 0;
      const { reading, score, detail } = spotDetails(spot ? conditionsFor(spot.spotId) : null);
      return (
        <Box component="li" key={title} sx={{ minHeight: { lg: '11.5rem' } }}>
          {isLoading ? (
            <HomeCardSkeleton rows={3} />
          ) : spot ? (
            <HomeCard title={title} to={goToSpotPage(spot.spotId, spot.slug)} featured={featured} tag={score && <Rating score={score} />}>
              <Typography sx={{ fontSize: featured ? '1.5rem' : '1.25rem', fontWeight: 600, lineHeight: 1.25 }}>{spot.spot}</Typography>
              <Box sx={{ mt: 'auto' }}>
                {reading ? <SwellReading reading={reading} size={featured ? 'hero' : 'large'} asRange heightColor={featured ? featuredAccent(theme) : undefined} /> : <CardValue value={null} />}
              </Box>
              <CardNote strong={featured}>{detail ?? 'No wind reading'}</CardNote>
            </HomeCard>
          ) : (
            <HomeCard title={title}>
              <CardValue value={null} />
              <CardNote>{hasFailed ? "Conditions didn't load" : 'Nothing to recommend nearby right now'}</CardNote>
            </HomeCard>
          )}
        </Box>
      );
    })}
  </Box>
);
};
