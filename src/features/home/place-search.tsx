import { useId, useMemo, useState } from 'react';
import { Autocomplete, Box, Button, InputAdornment, Skeleton, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { LinkRouter } from 'components';
import { visuallyHidden } from 'components/common/visually-hidden';
import { colorTokens } from 'config/theme';
import { MAX_RESULTS, searchPlaces, type PlaceOption } from 'utils/place-search';

interface PlaceSearchProps {
  label: string;
  placeholder: string;
  /** Plural used in messages: "spots", "buoys" */
  noun: string;
  options: PlaceOption[];
  /** Offered on focus, before anything is typed */
  nearby?: PlaceOption[];
  onSelect: (id: string) => void;
  browse: { to: string; label: string };
  isLoading?: boolean;
  hasFailed?: boolean;
  onRetry: () => void;
}

/** Search field for one kind of place. Picking a result opens its page. */
export const PlaceSearch = ({
  label, placeholder, noun, options, nearby = [], onSelect, browse, isLoading = false, hasFailed = false, onRetry,
}: PlaceSearchProps) => {
  const id = useId();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const isSearching = query.trim().length > 0;

  const matches = useMemo(() => (isSearching ? searchPlaces(options, query) : []), [isSearching, options, query]);
  const shown = isSearching ? matches.slice(0, MAX_RESULTS) : nearby;
  // With nothing typed and no location there is nothing useful to list
  const showList = isOpen && (isSearching || nearby.length > 0);
  const heading = !isSearching
    ? 'Near you'
    : matches.length > MAX_RESULTS
      ? `First ${MAX_RESULTS} of ${matches.length.toLocaleString('en-US')} matches. Keep typing to narrow them down.`
      : null;

  const status = !isSearching || !isOpen ? '' : matches.length === 0 ? `No ${noun} match` : `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`;

  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography component="label" id={`${id}-label`} htmlFor={id} sx={{ display: 'block', width: 'fit-content', fontSize: '1rem', fontWeight: 600, mb: 0.75 }}>
        {label}
      </Typography>

      {isLoading ? (
        <Skeleton aria-hidden="true" variant="rounded" width="100%" height={56} />
      ) : hasFailed ? (
        <Box role="alert" sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 56 }}>
          <Typography color="text.secondary">The list of {noun} didn&apos;t load.</Typography>
          <Button onClick={onRetry} sx={{ minHeight: 44, fontWeight: 600 }}>Try again</Button>
        </Box>
      ) : (
        <Autocomplete
          id={id}
          options={shown}
          filterOptions={(o) => o}
          getOptionLabel={(o) => o.name}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          groupBy={heading ? () => heading : undefined}
          value={null}
          inputValue={query}
          onInputChange={(_, value, reason) => reason !== 'reset' && setQuery(value)}
          onChange={(_, option) => {
            if (!option) return;
            setQuery('');
            onSelect(option.id);
          }}
          open={showList}
          onOpen={() => setIsOpen(true)}
          onClose={() => setIsOpen(false)}
          openOnFocus
          // Enter opens the best match, but only once something is typed
          autoHighlight={isSearching}
          blurOnSelect
          clearOnBlur={false}
          clearOnEscape
          forcePopupIcon={false}
          noOptionsText={`No ${noun} match “${query.trim()}”. Check the spelling, or browse by region.`}
          ListboxProps={{ style: { maxHeight: 'min(22rem, 45vh)' } }}
          componentsProps={{
            popper: { modifiers: [{ name: 'offset', options: { offset: [0, 6] } }] },
            paper: { sx: { border: 1, borderColor: 'divider' } },
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder={placeholder}
              InputProps={{
                ...params.InputProps,
                startAdornment: (
                  <InputAdornment position="start" sx={{ ml: 0.75, mr: 0.25 }}>
                    <SearchIcon sx={{ fontSize: 22, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              }}
              sx={(theme) => ({
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'background.paper',
                  '& fieldset': { borderColor: colorTokens[theme.palette.mode].textTertiary },
                },
                '& input': { textOverflow: 'ellipsis' },
                '& input::placeholder': { color: 'text.secondary', opacity: 1 },
              })}
            />
          )}
          renderOption={(props, option) => (
            <Box component="li" {...props} key={option.id}>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600, lineHeight: 1.35 }}>{option.name}</Typography>
                <Typography color="text.secondary" sx={{ fontSize: '0.875rem', lineHeight: 1.35 }}>{option.detail}</Typography>
              </Box>
            </Box>
          )}
          renderGroup={({ key, group, children }) => (
            <li key={key}>
              <Typography component="div" color="text.secondary" sx={{ px: 2, pt: 0.5, pb: 0.5, fontSize: '0.875rem' }}>{group}</Typography>
              <Box component="ul" sx={{ p: 0 }}>{children}</Box>
            </li>
          )}
        />
      )}

      <Box role="status" sx={visuallyHidden}>{status}</Box>
      <LinkRouter to={browse.to} underline="hover" sx={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: '0.875rem', fontWeight: 600 }}>
        {browse.label}
      </LinkRouter>
    </Box>
  );
};
