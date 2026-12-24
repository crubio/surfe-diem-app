import { Box } from '@mui/material';
import { colorTokens } from 'config/theme';
import type { ConditionScore } from 'utils/conditions';

/** Condition rating. The dot carries the colour; the word stays in text colour so it reads in both themes. */
export const Rating = ({ score }: { score: ConditionScore }) => (
  <Box sx={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 0.625, fontSize: '0.75rem', fontWeight: 600, color: 'text.primary' }}>
    <Box
      aria-hidden="true"
      sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: (theme) => (score.color === 'warning' ? colorTokens[theme.palette.mode].ratingFair : theme.palette[score.color].main) }}
    />
    <span>{score.label}</span>
  </Box>
);
