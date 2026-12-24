import { Box, Button, Typography } from '@mui/material';
import { useGeolocationStore } from '../../stores/geolocation-store';

/** Asks for a location once, with the button that grants it. */
const LocationPrompt = () => {
  const { isLoading, error, requestGeolocation } = useGeolocationStore();

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        gap: 2,
        p: 2.5,
        borderRadius: '16px',
        border: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Box role="status">
        <Typography sx={{ fontWeight: 600 }}>
          {error ? "We couldn't get your location" : 'See the best surf near you right now'}
        </Typography>
        <Typography color="text.secondary" sx={{ fontSize: '0.875rem' }}>
          {error
            ? 'Allow location for this site in your browser, then try again.'
            : 'Share your location to compare the spots around you.'}
        </Typography>
      </Box>
      <Button variant="contained" disableElevation disabled={isLoading} onClick={() => void requestGeolocation()} sx={{ borderRadius: '999px', px: 2.5, minHeight: 44, flexShrink: 0 }}>
        {isLoading ? 'Finding you…' : error ? 'Try again' : 'Use my location'}
      </Button>
    </Box>
  );
};

export default LocationPrompt;
