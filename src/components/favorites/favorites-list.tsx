import { useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, IconButton, Link, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { toast } from 'react-toastify';
import { useFavorites } from 'providers/favorites-provider';
import { useLineupData } from '../../hooks/useLineupData';
import { useScrollEdges } from '../../hooks/useScrollEdges';
import type { Buoy, Favorite, FavoriteCreate, Spot } from 'types';
import { bestOfLineup, buildLineup, loadLineupSort, saveLineupSort, sortLineup, type LineupItem } from 'utils/lineup';
import { LineupAddPanel, QuickAdd, pillSx } from './lineup-add';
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

/** "My lineup": saved spots and buoys with live readings, directly under the hero. */
export const FavoritesList = ({ spots, buoys, nearbySpots = [], isNearbyLoading = false, onTrack }: FavoritesListProps) => {
  const { favorites, addFavorite, removeFavorite, restoreFavorite, isFavorited } = useFavorites();
  const { data, isFetching } = useLineupData(favorites);
  const [sort, setSort] = useState(loadLineupSort);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const edges = useScrollEdges(scrollerRef, favorites.length);

  const isEmpty = favorites.length === 0;
  const lineup = buildLineup(favorites, data, spots);
  const items = sortLineup(lineup, sort);
  const best = bestOfLineup(lineup);
  const suggestions = nearbySpots.filter((spot) => !isFavorited(spot.id, 'spot')).slice(0, 4);

  const add = (favorite: FavoriteCreate, source: string) => {
    addFavorite(favorite);
    // The first add replaces the empty state, and the pressed button with it
    if (isEmpty && !isAdding) sectionRef.current?.focus({ preventScroll: true });
    onTrack?.('lineup_add', { type: favorite.type, id: favorite.id, source });
  };

  const remove = ({ favorite, label }: LineupItem) => {
    removeFavorite(favorite.id, favorite.type);
    if (favorites.length === 1) setIsEditing(false);
    onTrack?.('lineup_remove', { type: favorite.type, id: favorite.id });
    // The pressed button is gone; keep keyboard focus in the section
    sectionRef.current?.focus({ preventScroll: true });
    toast(({ closeToast }) => (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <span>Removed {label}</span>
        <Button size="small" sx={pillSx} onClick={() => { restoreFavorite(favorite); closeToast?.(); }}>Undo</Button>
      </Box>
    ), { closeOnClick: false });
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
      onClick={() => setIsAdding(true)}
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
      sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', outline: 'none' }}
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
            <Box sx={{ display: 'flex', gap: 1, mx: { xs: -2, sm: 0 }, px: { xs: 2, sm: 0 }, overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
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
                noWrap
                sx={{ order: { xs: 1, md: 0 }, flex: { xs: '1 0 100%', md: '1 1 0' }, minWidth: 0, fontSize: '0.875rem', lineHeight: '24px', minHeight: 24, color: 'text.secondary' }}
              >
                {best && (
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
                    <IconButton size="small" color="inherit" aria-label="Scroll lineup left" onClick={() => scrollByPage(-1)} disabled={!edges.start}><ChevronLeft /></IconButton>
                    <IconButton size="small" color="inherit" aria-label="Scroll lineup right" onClick={() => scrollByPage(1)} disabled={!edges.end}><ChevronRight /></IconButton>
                  </Box>
                )}
                {favorites.length > 1 && (
                  <Button size="small" variant="text" aria-pressed={sort === 'best'} onClick={toggleSort} sx={{ ...pillSx, px: 1.25, ...(sort === 'best' && { bgcolor: 'action.selected' }) }}>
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
                <Box component="li" key={item.key} sx={{ flex: '1 0 224px', minWidth: 224, maxWidth: 300, scrollSnapAlign: 'start' }}>
                  <LineupCard
                    item={item}
                    isLoading={isFetching}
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
      {/* Outside both layouts, so the first add doesn't close it */}
      <LineupAddPanel
        open={isAdding}
        onClose={() => setIsAdding(false)}
        anchorRef={addButtonRef}
        spots={spots}
        buoys={buoys}
        nearbySpots={suggestions}
        isSaved={isFavorited}
        onAdd={add}
      />
    </Box>
  );
};
