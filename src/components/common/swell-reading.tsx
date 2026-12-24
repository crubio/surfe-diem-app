import { Box } from '@mui/material';
import { spokenReading, type LineupReading } from 'utils/lineup';
import { DirectionArrow } from './direction-arrow';
import { visuallyHidden } from './visually-hidden';

/** Height, period and direction on one line, height largest. `large` is for the picks cards. */
export const SwellReading = ({ reading, large = false }: { reading: LineupReading; large?: boolean }) => {
  const rest = { fontSize: large ? '1.125rem' : '0.9375rem', fontWeight: 600 };
  return (
    <>
      <Box component="span" sx={visuallyHidden}>{spokenReading(reading)}</Box>
      <Box aria-hidden="true" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: large ? 1.75 : 1.25, whiteSpace: 'nowrap', fontFamily: 'fontFamilyDisplay', lineHeight: 1 }}>
        <Box component="span" sx={{ fontSize: large ? '2.5rem' : '1.625rem', fontWeight: 700, letterSpacing: '-0.03em' }}>
          {reading.heightFt.toFixed(1)}
          <Box component="span" sx={{ ml: 0.375, fontSize: large ? '1.125rem' : '0.875rem', fontWeight: 600, letterSpacing: 0 }}>ft</Box>
        </Box>
        {reading.periodS != null && <Box component="span" sx={rest}>{Math.round(reading.periodS)}s</Box>}
        {reading.direction && (
          <Box component="span" sx={rest}>
            {reading.directionDeg != null && <DirectionArrow deg={reading.directionDeg} lowConfidence={false} />}
            {reading.direction}
          </Box>
        )}
      </Box>
    </>
  );
};
