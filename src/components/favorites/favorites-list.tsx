import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, IconButton, Link, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { toast } from 'react-toastify';
import { useFavorites } from 'providers/favorites-provider';
import { useLineupData } from '../../hooks/useLineupData';
import { useScrollEdges } from '../../hooks/useScrollEdges';
import type { Buoy, Favorite, FavoriteCreate, Spot } from 'types';
import { bestOfLineup, buildLineup, favoriteLabel, loadLineupSort, saveLineupSort, sortLineup, type LineupItem } from 'utils/lineup';
import { visuallyHidden } from '../common/visually-hidden';
import { LineupAddPanel, QuickAdd, focusSx, pillSx } from './lineup-add';
import { LineupCard } from './lineup-card';

interface FavoritesListProps {
  spots: Spot[];
  buoys: Buoy[];
  /** Closest spots to the visitor, offered as one-tap adds; undefined until a location is known */
  nearbySpots?: Spot[];
  isNearbyLoading?: boolean;
  onTrack?: (interaction: string, metadata?: Record<string, unknown>) => void;
}

const FADE = 24;
const UNDO_TOAST = 'lineup-undo';

/** "My lineup": saved spots and buoys with live readings, directly under the hero. */
export const FavoritesList = ({ spots, buoys, nearbySpots = [], isNearbyLoading = false, onTrack }: FavoritesListProps) => {
  const { favorites, addFavorite, removeFavorite, restoreFavorite, isFavorited } = useFavorites();
  const { data, isFetching, isError, refetch } = useLineupData(favorites);
  const [sort, setSort] = useState(loadLineupSort);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  /** Last add, removal or undo, for screen readers and the Add panel */
  const [message, setMessage] = useState('');
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const edges = useScrollEdges(scrollerRef, favorites.length);

  const isEmpty = favorites.length === 0;
  const lineup = buildLineup(favorites, data, spots);
  const items = sortLineup(lineup, sort);
  const best = bestOfLineup(lineup);
  const hasFailed = !isFetching && (isError || !!data?.isIncomplete);
  const suggestions = nearbySpots.filter((spot) => !isFavorited(spot.id, 'spot')).slice(0, 4);

  const loadStatus = isEmpty || isFetching
    ? ''
    : hasFailed
      ? "Couldn't load conditions."
      : `Conditions loaded.${best ? ` Best right now: ${best.item.label}, ${best.item.score!.label.toLowerCase()}.` : ''}`;

  // Pressed buttons that disappear would drop keyboard focus to the top of the page
  const keepFocus = () => sectionRef.current?.focus({ preventScroll: true });

  useEffect(() => () => toast.dismiss(UNDO_TOAST), []);

  const add = (favorite: FavoriteCreate, source: string) => {
    addFavorite(favorite);
    setMessage(`${favoriteLabel(favorite)} added to your lineup`);
    if (!isAdding) keepFocus();
    onTrack?.('lineup_add', { type: favorite.type, id: favorite.id, source });
  };

  const remove = ({ favorite, label }: LineupItem) => {
    removeFavorite(favorite.id, favorite.type);
    if (favorites.length === 1) setIsEditing(false);
    onTrack?.('lineup_remove', { type: favorite.type, id: favorite.id });
    setMessage('');
    keepFocus();
    const undo = () => {
      restoreFavorite(favorite);
      setMessage(`${label} is back in your lineup`);
      toast.dismiss(UNDO_TOAST);
      keepFocus();
    };
    // A function: toastify adds its own props to a plain element, which would reach the DOM
    const content = () => (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <span>Removed {label}</span>
        <Button size="small" sx={pillSx} onClick={undo}>Undo</Button>
      </Box>
    );
    // Stays until dismissed: a timed Undo is too quick for some people. One at a time, for the latest removal.
    if (toast.isActive(UNDO_TOAST)) toast.update(UNDO_TOAST, { render: content });
    else toast(content, { toastId: UNDO_TOAST, autoClose: false, closeOnClick: false });
  };

  const toggleSort = () => {
    const next = sort === 'best' ? 'saved' : 'best';
    setSort(next);
    saveLineupSort(next);
    scrollerRef.current?.scrollTo?.({ left: 0 });
    onTrack?.('lineup_sort', { sort: next });
  };

  const scrollByPage = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const trackOpen = (favorite: Favorite, source: string) =>
    onTrack?.('lineup_open', { type: favorite.type, id: favorite.id, source });

  // Fades only the edges that have more items behind them
  const mask = `linear-gradient(to right, ${edges.start ? 'transparent' : '#000'} 0, #000 ${FADE}px, #000 calc(100% - ${FADE}px), ${edges.end ? 'transparent' : '#000'} 100%)`;

  const heading = (
    <Typography component="h2" sx={{ fontFamily: 'fontFamilyDisplay', fontWeight: 700, fontSize: '1.25rem', letterSpacing: '-0.02em', lineHeight: 1.2, whiteSpace: 'nowrap' }}>
      My lineup
    </Typography>
  );

  const addButton = (
    <Button
      ref={addButtonRef}
      size="small"
      variant={isEmpty ? 'contained' : 'text'}
      disableElevation
      startIcon={<AddIcon />}
      aria-haspopup="dialog"
      onClick={() => { setMessage(''); setIsAdding(true); }}
      sx={{ ...pillSx, px: 1.75, flexShrink: 0 }}
    >
      {isEmpty ? 'Find a spot' : 'Add'}
    </Button>
  );

  return (
    <Box
      component="section"
      ref={sectionRef}
      tabIndex={-1}
      aria-label="My lineup"
      sx={{ position: 'relative', bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', outline: 'none' }}
    >
      <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3 }, py: { xs: 1.5, sm: 2 } }}>
        {isEmpty ? (
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, alignItems: { md: 'center' }, justifyContent: 'space-between', gap: 1.5 }}>
            <Box>
              {heading}
              <Typography color="text.secondary" sx={{ fontSize: '0.875rem', mt: 0.25 }}>
                Save the spots you surf to see their swell, wind and rating here every visit.
              </Typography>
            </Box>
            {/* One scrolling row, so suggestions arriving never change the height */}
            <Box sx={{ display: 'flex', gap: 1, mx: { xs: -2, sm: -0.5 }, px: { xs: 2, sm: 0.5 }, my: -0.5, py: 0.5, overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
              {addButton}
              <QuickAdd spots={suggestions} isLoading={isNearbyLoading} onAdd={add} />
            </Box>
          </Box>
        ) : (
          <>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 2, mb: 1 }}>
              {heading}
              {/* Reserved while loading, so the answer arriving doesn't move the cards. Own row on phones. */}
              <Typography
                component="div"
                sx={{ order: { xs: 1, md: 0 }, flex: { xs: '1 0 100%', md: '1 1 0' }, minWidth: 0, fontSize: '0.875rem', lineHeight: 1.5, minHeight: '1.5em', color: 'text.secondary' }}
              >
                {hasFailed ? (
                  <>
                    Couldn&apos;t load {data?.isIncomplete ? 'some ' : ''}conditions.{' '}
                    <Link component="button" type="button" onClick={() => { void refetch(); keepFocus(); }} sx={{ fontWeight: 600, fontSize: 'inherit', verticalAlign: 'baseline', py: { xs: 1, sm: 0 }, my: { xs: -1, sm: 0 } }}>
                      Try again
                    </Link>
                  </>
                ) : best && (
                  <>
                    Best right now:{' '}
                    <Link component={RouterLink} to={best.item.to} onClick={() => trackOpen(best.item.favorite, 'best')} underline="hover" sx={{ fontWeight: 600 }}>
                      {best.item.label}
                    </Link>
                    {best.tied > 0 && ` and ${best.tied} more`}, {best.item.score!.label.toLowerCase()}
                  </>
                )}
              </Typography>
              <Box sx={{ ml: 'auto', mr: { xs: -1, sm: 0 }, display: 'flex', alignItems: 'center' }}>
                {(edges.start || edges.end) && (
                  <Box sx={{ display: { xs: 'none', sm: 'flex' }, color: 'text.secondary', mr: 1 }}>
                    <IconButton size="small" color="inherit" sx={focusSx} aria-label="Scroll lineup left" onClick={() => scrollByPage(-1)} disabled={!edges.start}><ChevronLeft /></IconButton>
                    <IconButton size="small" color="inherit" sx={focusSx} aria-label="Scroll lineup right" onClick={() => scrollByPage(1)} disabled={!edges.end}><ChevronRight /></IconButton>
                  </Box>
                )}
                {favorites.length > 1 && (
                  <Button size="small" variant="text" aria-pressed={sort === 'best'} startIcon={sort === 'best' ? <CheckIcon /> : undefined} onClick={toggleSort} sx={{ ...pillSx, px: 1.25, ...(sort === 'best' && { bgcolor: 'action.selected' }) }}>
                    Best first
                  </Button>
                )}
                <Button size="small" variant="text" aria-label={isEditing ? 'Done editing my lineup' : 'Edit my lineup'} onClick={() => setIsEditing(!isEditing)} sx={{ ...pillSx, px: 1.25, minWidth: 0 }}>
                  {isEditing ? 'Done' : 'Edit'}
                </Button>
                {addButton}
              </Box>
            </Box>

            <Box
              component="ul"
              ref={scrollerRef}
              // Safari drops list semantics when list-style is none
              role="list"
              sx={{
                listStyle: 'none',
                m: 0,
                p: 0,
                display: 'flex',
                gap: 1.25,
                overflowX: 'auto',
                scrollSnapType: 'x proximity',
                overscrollBehaviorX: 'contain',
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': { display: 'none' },
                maskImage: mask,
                WebkitMaskImage: mask,
              }}
            >
              {items.map((item) => (
                <Box component="li" key={item.key} sx={{ flex: '1 0 14rem', minWidth: 'min(14rem, 100%)', maxWidth: 'min(18.75rem, 100%)', scrollSnapAlign: 'start' }}>
                  <LineupCard
                    item={item}
                    isLoading={isFetching}
                    hasFailed={hasFailed}
                    isBest={item.key === best?.item.key}
                    isEditing={isEditing}
                    onOpen={() => trackOpen(item.favorite, 'card')}
                    onRemove={() => remove(item)}
                  />
                </Box>
              ))}
            </Box>
          </>
        )}
      </Container>
      <Box role="status" sx={visuallyHidden}>{message}</Box>
      <Box role="status" sx={visuallyHidden}>{loadStatus}</Box>
      {/* Outside both layouts, so the first add doesn't close it */}
      <LineupAddPanel
        open={isAdding}
        onClose={() => setIsAdding(false)}
        anchorRef={addButtonRef}
        spots={spots}
        buoys={buoys}
        nearbySpots={suggestions}
        message={message}
        isSaved={isFavorited}
        onAdd={add}
      />
    </Box>
  );
};
