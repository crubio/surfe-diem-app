import { Box, IconButton, Skeleton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { Link as RouterLink } from 'react-router-dom';
import type { LineupItem } from 'utils/lineup';
import { Rating } from '../common/rating';
import { SwellReading } from '../common/swell-reading';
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
            score ? <Rating score={score} /> : <Box component="span" sx={{ flexShrink: 0, fontSize: '0.75rem', fontWeight: 600, color: 'text.secondary' }}>Buoy</Box>
          )}
        </Box>

        {reading ? (
          <SwellReading reading={reading} />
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
