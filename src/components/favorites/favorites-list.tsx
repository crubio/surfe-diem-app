import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, IconButton, Typography } from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import { Favorite, BuoyBatchData, BatchConditionsResult } from '../../types';
import { goToSpotPage, goToBuoyPage } from '../../utils/routing';
import { getSwellDirectionText } from 'utils/swell';
import { getDisplaySwell } from 'utils/swell-power';
import { metersToFeet } from 'utils/nws-parser';

interface FavoritesListProps {
  favorites: Favorite[];
  currentData?: {
    buoys?: BuoyBatchData[];
    spots?: BatchConditionsResult[];
  };
}

const ITEM_WIDTH = 184;

const swellLine = (favorite: Favorite, data?: BuoyBatchData | BatchConditionsResult): string | null => {
  if (!data) return null;

  if (favorite.type === 'buoy') {
    const observation = (data as BuoyBatchData).observation;
    const swell = Array.isArray(observation) ? observation[1] : undefined;
    if (!swell?.swell_height) return null;
    return [swell.swell_height, swell.period && `${swell.period}s`, swell.direction].filter(Boolean).join(' • ');
  }

  const conditions = (data as BatchConditionsResult).conditions;
  const swell = conditions ? getDisplaySwell(conditions) : null;
  if (!swell) return null;
  return [
    `${metersToFeet(swell.heightM).toFixed(1)}ft`,
    swell.periodS != null && `${Math.round(swell.periodS)}s`,
    swell.direction != null && getSwellDirectionText(swell.direction),
  ].filter(Boolean).join(' • ');
};

interface FavoriteItemProps {
  favorite: Favorite;
  data?: BuoyBatchData | BatchConditionsResult;
}

/** Two-line card: name, then the swell reading (or the subregion when there is none). */
const FavoriteItem: React.FC<FavoriteItemProps> = ({ favorite, data }) => {
  const swell = swellLine(favorite, data);
  const to = favorite.type === 'spot'
    ? goToSpotPage(favorite.id as number)
    : goToBuoyPage(favorite.id as string);

  return (
    <Box
      component={RouterLink}
      to={to}
      title={favorite.subregion_name ? `${favorite.name}, ${favorite.subregion_name}` : favorite.name}
      sx={{
        height: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        minHeight: 52,
        px: 1.5,
        py: 0.75,
        borderRadius: 1.5,
        border: 1,
        borderColor: 'divider',
        borderLeft: 3,
        borderLeftColor: favorite.type === 'spot' ? 'primary.main' : 'secondary.main',
        bgcolor: 'background.default',
        color: 'text.primary',
        textDecoration: 'none',
        transition: 'background-color 0.15s ease',
        '&:hover': { bgcolor: 'action.hover' },
        '&:focus-visible': { outline: 2, outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      <Typography noWrap sx={{ fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.3 }}>
        {favorite.name}
      </Typography>
      {swell ? (
        <Typography noWrap sx={{ fontFamily: 'fontFamilyDisplay', fontSize: '0.8125rem', fontWeight: 600, lineHeight: 1.3 }}>
          {swell}
        </Typography>
      ) : (
        <Typography noWrap color="text.secondary" sx={{ fontSize: '0.75rem', lineHeight: 1.3 }}>
          {favorite.subregion_name || '—'}
        </Typography>
      )}
    </Box>
  );
};

/** Tracks whether a horizontal scroller has content hidden past either edge. */
const useScrollEdges = (ref: React.RefObject<HTMLDivElement>, itemCount: number) => {
  const [edges, setEdges] = useState({ start: false, end: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    // 1px slack absorbs sub-pixel scroll positions
    setEdges({
      start: el.scrollLeft > 1,
      end: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [ref, update, itemCount]);

  return edges;
};

/** "My lineup": saved spots and buoys as one horizontally scrolling row, directly under the hero. */
export const FavoritesList: React.FC<FavoritesListProps> = ({ favorites, currentData }) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const edges = useScrollEdges(scrollerRef, favorites.length);

  const resolveData = (favorite: Favorite) => {
    if (favorite.type === 'spot') {
      return currentData?.spots?.find((s) => String(s.spot_id) === String(favorite.id));
    }
    return currentData?.buoys?.find((b) => String(b.id) === String(favorite.id));
  };

  const scrollByPage = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  // Fades only the edges that have more items behind them
  const fade = 24;
  const mask = `linear-gradient(to right, ${edges.start ? 'transparent' : '#000'} 0, #000 ${fade}px, #000 calc(100% - ${fade}px), ${edges.end ? 'transparent' : '#000'} 100%)`;

  const arrowSx = {
    display: { xs: 'none', sm: 'inline-flex' },
    flexShrink: 0,
    color: 'text.secondary',
    '&.Mui-disabled': { opacity: 0.3 },
  } as const;

  return (
    <Box component="section" aria-label="My lineup" sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
      <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3 }, py: 1, display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 } }}>
        <Box sx={{ flexShrink: 0, display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
          <Typography component="h2" sx={{ fontFamily: 'fontFamilyDisplay', fontWeight: 700, fontSize: { xs: '0.875rem', sm: '1rem' }, whiteSpace: 'nowrap' }}>
            My lineup
          </Typography>
          {favorites.length > 0 && (
            <Typography color="text.secondary" sx={{ fontSize: '0.75rem' }}>
              {favorites.length} saved
            </Typography>
          )}
        </Box>

        {favorites.length === 0 ? (
          <Typography color="text.secondary" sx={{ fontSize: '0.875rem', py: 1.5 }}>
            No favorites yet — add spots and buoys from their detail pages.
          </Typography>
        ) : (
          <>
            <IconButton size="small" aria-label="Scroll lineup left" onClick={() => scrollByPage(-1)} disabled={!edges.start} sx={arrowSx}>
              <ChevronLeft />
            </IconButton>
            <Box
              ref={scrollerRef}
              role="list"
              sx={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                gap: 1,
                py: 0.5,
                overflowX: 'auto',
                scrollSnapType: 'x proximity',
                overscrollBehaviorX: 'contain',
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': { display: 'none' },
                maskImage: mask,
                WebkitMaskImage: mask,
              }}
            >
              {favorites.map((favorite) => (
                <Box key={`${favorite.type}-${favorite.id}`} role="listitem" sx={{ flex: `0 0 ${ITEM_WIDTH}px`, scrollSnapAlign: 'start' }}>
                  <FavoriteItem favorite={favorite} data={resolveData(favorite)} />
                </Box>
              ))}
            </Box>
            <IconButton size="small" aria-label="Scroll lineup right" onClick={() => scrollByPage(1)} disabled={!edges.end} sx={arrowSx}>
              <ChevronRight />
            </IconButton>
          </>
        )}
      </Container>
    </Box>
  );
};
