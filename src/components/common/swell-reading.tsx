import { Box } from '@mui/material';
import { spokenReading, type LineupReading } from 'utils/lineup';
import { DirectionArrow } from './direction-arrow';
import { visuallyHidden } from './visually-hidden';

const SIZES = {
  small: { height: '1.625rem', rest: '0.9375rem', gap: 1.25 },
  medium: { height: '1.75rem', rest: '0.9375rem', gap: 1.25 },
  large: { height: '2.25rem', rest: '1.0625rem', gap: 1.5 },
  hero: { height: { xs: '2.5rem', sm: '3.25rem' }, rest: { xs: '1rem', sm: '1.25rem' }, gap: { xs: 1.25, sm: 2 } },
} as const;

interface SwellReadingProps {
  reading: LineupReading;
  size?: keyof typeof SIZES;
  /** Show the height as the usual one-foot range, "3.9–4.9" */
  asRange?: boolean;
  /** Colour for the height; the text colour when left out */
  heightColor?: string;
}

/** Height, period and direction on one line, height largest. */
export const SwellReading = ({ reading, size = 'small', asRange = false, heightColor }: SwellReadingProps) => {
  const { height, rest, gap } = SIZES[size];
  const restSx = { fontSize: rest, fontWeight: 600 };
  return (
    <>
      <Box component="span" sx={visuallyHidden}>{spokenReading(reading, asRange)}</Box>
      <Box aria-hidden="true" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: gap, rowGap: 0.5, whiteSpace: 'nowrap', fontFamily: 'fontFamilyDisplay', lineHeight: 1 }}>
        <Box component="span" sx={{ fontSize: height, fontWeight: 700, letterSpacing: '-0.03em', color: heightColor }}>
          {reading.heightFt.toFixed(1)}{asRange && `–${(reading.heightFt + 1).toFixed(1)}`}
          <Box component="span" sx={{ ml: 0.375, fontSize: rest, fontWeight: 600, letterSpacing: 0 }}>ft</Box>
        </Box>
        {reading.periodS != null && <Box component="span" sx={restSx}>{Math.round(reading.periodS)}s</Box>}
        {reading.direction && (
          <Box component="span" sx={restSx}>
            {reading.directionDeg != null && <DirectionArrow deg={reading.directionDeg} lowConfidence={false} />}
            {reading.direction}
          </Box>
        )}
      </Box>
    </>
  );
};
