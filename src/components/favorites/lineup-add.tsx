import { ReactNode, RefObject, useMemo, useState } from 'react';
import { Autocomplete, Box, Button, Popover, type PopperProps, Skeleton, TextField, Typography, createFilterOptions } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import type { Buoy, FavoriteCreate, Spot } from 'types';
import { buoyPlace } from 'config/seo-meta';
import { buoyToFavorite, spotToFavorite } from 'utils/lineup';

/** Same focus ring as the lineup cards; MUI's own focus tint is too faint to find */
export const focusSx = { '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '2px' } } as const;

export const pillSx = { ...focusSx, borderRadius: '999px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap', minHeight: { xs: 44, sm: 36 } } as const;

interface QuickAddProps {
  spots: Spot[];
  isLoading?: boolean;
  onAdd: (favorite: FavoriteCreate, source: string) => void;
}

/** One-tap buttons for nearby spots. */
export const QuickAdd = ({ spots, isLoading = false, onAdd }: QuickAddProps) => {
  if (isLoading) {
    return <>{[104, 128, 112].map((width) => <Skeleton key={width} aria-hidden="true" variant="rounded" width={width} sx={{ height: { xs: 44, sm: 36 }, borderRadius: '999px', flexShrink: 0 }} />)}</>;
  }
  return (
    <>
      {spots.map((spot) => (
        <Button
          key={spot.id}
          size="small"
          variant="outlined"
          startIcon={<AddIcon />}
          aria-label={`Add ${spot.name} to my lineup`}
          onClick={() => onAdd(spotToFavorite(spot), 'nearby')}
          sx={{ ...pillSx, px: 1.75, flexShrink: 0 }}
        >
          {spot.name}
        </Button>
      ))}
    </>
  );
};

type Option = { key: string; label: string; region: string; group: string; favorite: FavoriteCreate };

// ~2,000 spots and ~400 buoys: render only the first matches
const filterOptions = createFilterOptions<Option>({ limit: 60, stringify: (o) => `${o.label} ${o.region} ${o.favorite.id}` });

/** Shows the matches inside the panel instead of floating them over the page */
const InlineResults = ({ open, children }: PopperProps) =>
  open ? <Box sx={{ mt: 1, mx: -2 }}>{children as ReactNode}</Box> : null;

interface LineupAddPanelProps {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement>;
  spots: Spot[];
  buoys: Buoy[];
  nearbySpots: Spot[];
  /** Confirms the last add; the page behind an open panel is hidden from screen readers */
  message: string;
  isSaved: (id: string, type: 'spot' | 'buoy') => boolean;
  onAdd: (favorite: FavoriteCreate, source: string) => void;
}

/** Search over every spot and buoy. Stays open after a pick, so several can be added in a row. */
export const LineupAddPanel = ({ open, onClose, anchorRef, spots, buoys, nearbySpots, message, isSaved, onAdd }: LineupAddPanelProps) => {
  const [query, setQuery] = useState('');
  const isSearching = query.trim().length > 0;

  const options = useMemo<Option[]>(() => {
    if (!open) return [];
    return [
      ...spots.map((s) => ({ key: `spot-${s.id}`, label: s.name, region: s.subregion_name ?? '', group: 'Surf spots', favorite: spotToFavorite(s) })),
      ...buoys.map((b) => ({ key: `buoy-${b.location_id}`, label: buoyPlace(b) || b.name, region: `Buoy ${b.location_id}`, group: 'Buoys', favorite: buoyToFavorite(b) })),
    ];
  }, [open, spots, buoys]);

  const close = () => {
    onClose();
    setQuery('');
  };

  return (
    <Popover
      open={open}
      anchorEl={() => anchorRef.current as HTMLElement}
      onClose={close}
      // The button that opened the panel may be gone (the first add replaces the empty state)
      disableRestoreFocus
      TransitionProps={{ onExited: () => anchorRef.current?.focus() }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      slotProps={{ paper: { role: 'dialog', 'aria-label': 'Add to my lineup', sx: { width: 360, maxWidth: 'calc(100vw - 32px)', p: 2, mt: 0.5 } } as object }}
    >
      <Autocomplete
        options={options.filter((o) => !isSaved(String(o.favorite.id), o.favorite.type))}
        filterOptions={filterOptions}
        groupBy={(o) => o.group}
        getOptionLabel={(o) => o.label}
        isOptionEqualToValue={(a, b) => a.key === b.key}
        value={null}
        inputValue={query}
        onInputChange={(_, value, reason) => setQuery(reason === 'reset' ? '' : value)}
        onChange={(_, option) => option && onAdd(option.favorite, 'search')}
        // The list opens once there is something to match; before that the nearby spots show
        open={isSearching}
        PopperComponent={InlineResults}
        componentsProps={{ paper: { elevation: 0 } }}
        ListboxProps={{ style: { maxHeight: '15rem' } }}
        noOptionsText="No spots or buoys match"
        blurOnSelect={false}
        forcePopupIcon={false}
        renderInput={(params) => <TextField {...params} autoFocus size="small" label="Search spots and buoys" />}
        renderOption={(props, option) => (
          <Box component="li" {...props} key={option.key}>
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap sx={{ fontSize: '0.875rem', fontWeight: 600 }}>{option.label}</Typography>
              <Typography noWrap color="text.secondary" sx={{ fontSize: '0.75rem' }}>{option.region}</Typography>
            </Box>
          </Box>
        )}
      />
      <Typography role="status" sx={{ fontSize: '0.8125rem', fontWeight: 600, mt: message && !isSearching ? 1.5 : 0 }}>
        {!isSearching && message}
      </Typography>
      {!isSearching && nearbySpots.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography color="text.secondary" sx={{ fontSize: '0.8125rem', mb: 1 }}>Near you</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <QuickAdd spots={nearbySpots} onAdd={onAdd} />
          </Box>
        </Box>
      )}
    </Popover>
  );
};
