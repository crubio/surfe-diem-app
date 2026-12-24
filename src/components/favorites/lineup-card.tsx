import { Box, IconButton, Skeleton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { Link as RouterLink } from 'react-router-dom';
import { colorTokens } from 'config/theme';
import { spokenReading, type LineupItem } from 'utils/lineup';
import { DirectionArrow } from '../common/direction-arrow';
import { visuallyHidden } from '../common/visually-hidden';
import { focusSx } from './lineup-add';

/** Reserved, so readings arriving late never move the page. In rem, so it grows with the reader's text size. */
const CARD_MIN_HEIGHT = '6.25rem';

interface LineupCardProps {
  item: LineupItem;
  isLoading: boolean;
  /** The last load failed, so a missing reading isn't the spot's fault */
  hasFailed: boolean;
  isBest: boolean;
  isEditing: boolean;
  onOpen: () => void;
  onRemove: () => void;
}

/** Name and rating, then the swell, then wind (spots) or the age of the reading (buoys). */
export const LineupCard = ({ item, isLoading, hasFailed, isBest, isEditing, onOpen, onRemove }: LineupCardProps) => {
  const { favorite, label, reading, score, detail } = item;
  const isBuoy = favorite.type === 'buoy';

  return (
    <Box sx={{ position: 'relative', height: '100%', minHeight: CARD_MIN_HEIGHT, display: 'flex' }}>
      <Box
        component={RouterLink}
        to={item.to}
        onClick={onOpen}
        title={favorite.subregion_name ? `${favorite.name}, ${favorite.subregion_name}` : favorite.name}
        sx={{
          flex: 1,
          minWidth: 0,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          px: 1.75,
          py: 1.25,
          borderRadius: '12px',
          border: 1,
          borderColor: isBest ? 'primary.main' : 'divider',
          bgcolor: 'background.default',
          color: 'text.primary',
          textDecoration: 'none',
          transition: 'border-color 0.15s ease',
          '&:hover': { borderColor: 'primary.main' },
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pr: isEditing ? 3.5 : 0 }}>
          <Typography noWrap sx={{ flex: 1, minWidth: 0, fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.4 }}>
            {label}
          </Typography>
          {!isEditing && (score || isBuoy) && (
            <Box sx={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 0.625, fontSize: '0.75rem', fontWeight: 600 }}>
              {/* The dot carries the colour; the word stays in text colour so it is readable in both themes */}
              {score && <Box aria-hidden="true" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: (theme) => (score.color === 'warning' ? colorTokens[theme.palette.mode].ratingFair : theme.palette[score.color].main) }} />}
              <Box component="span" sx={{ color: score ? 'text.primary' : 'text.secondary' }}>{score ? score.label : 'Buoy'}</Box>
            </Box>
          )}
        </Box>

        {reading ? (
          <>
            <Box component="span" sx={visuallyHidden}>{spokenReading(reading)}</Box>
            <Box aria-hidden="true" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1.25, whiteSpace: 'nowrap', fontFamily: 'fontFamilyDisplay', lineHeight: 1 }}>
              <Box component="span" sx={{ fontSize: '1.625rem', fontWeight: 700, letterSpacing: '-0.03em' }}>
                {reading.heightFt.toFixed(1)}
                <Box component="span" sx={{ ml: 0.375, fontSize: '0.875rem', fontWeight: 600, letterSpacing: 0 }}>ft</Box>
              </Box>
              {reading.periodS != null && (
                <Box component="span" sx={{ fontSize: '0.9375rem', fontWeight: 600 }}>{Math.round(reading.periodS)}s</Box>
              )}
              {reading.direction && (
                <Box component="span" sx={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                  {reading.directionDeg != null && <DirectionArrow deg={reading.directionDeg} lowConfidence={false} />}
                  {reading.direction}
                </Box>
              )}
            </Box>
          </>
        ) : isLoading ? (
          <Skeleton aria-hidden="true" variant="rounded" width="70%" height="1.5rem" />
        ) : (
          <Typography color="text.secondary" sx={{ fontSize: '0.875rem', lineHeight: '1.625rem' }}>{hasFailed ? "Didn't load" : 'No reading right now'}</Typography>
        )}

        <Typography noWrap color="text.secondary" sx={{ fontSize: '0.75rem', lineHeight: 1.4, minHeight: '1.4em' }}>
          {detail ?? favorite.subregion_name ?? `Buoy ${favorite.id}`}
        </Typography>
      </Box>

      {isEditing && (
        <IconButton
          onClick={onRemove}
          aria-label={`Remove ${label} from my lineup`}
          sx={{ position: 'absolute', top: 0, right: 0, width: 44, height: 44, color: 'text.primary', ...focusSx, '&.Mui-focusVisible': { ...focusSx['&.Mui-focusVisible'], outlineOffset: '-6px' } }}
        >
          <CloseIcon sx={{ fontSize: '1.125rem' }} />
        </IconButton>
      )}
    </Box>
  );
};
