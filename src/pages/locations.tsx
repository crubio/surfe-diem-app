import { getLatestObservation, getLocation, getSurfSpotClosest } from "@features/locations/api/locations"
import { Box, Button, Chip, Divider, Paper, Typography, useTheme } from "@mui/material"
import { useQuery } from "@tanstack/react-query"
import { SEO, BuoyStructuredData, PageContainer, StaticFallback, StaticPlaceholder } from "components"
import { useParams } from "react-router-dom"
import { formatLatLong } from "utils/common"
import { formatReadingAge } from "utils/timezone"
import { LazySingleMap } from "@features/maps/lazy-single-map"
import { MetricTile } from "components/common/metric-tile"
import { useFavorites } from "providers/favorites-provider"
import { Favorite as FavoriteIcon, FavoriteBorder as FavoriteBorderIcon } from '@mui/icons-material'
import { useColorMode } from "providers/theme-provider"
import { colorTokens } from "config/theme"
import type { Favorite } from "types"
import { buoyMeta, buoyLabel, spotPath, cleanName, NEARBY_TEXT, NEARBY_SPOTS_LIMIT } from "config/seo-meta"
import { NearbyPlaces, BuoyClimate } from "@features/locations/components"
import { useNearbySpots } from "hooks"


const LocationsPage = () => {
  const params = useParams()
  const { locationId } = params
  const theme = useTheme();
  const { mode } = useColorMode();
  const tokens = colorTokens[mode];
  const { isFavorited, addFavorite, removeFavorite } = useFavorites();

  const { data: locationData, isError: isLocationError, error } = useQuery({
    queryKey: ['location', locationId],
    queryFn: () => getLocation(locationId),
    retry: 2,
  });

  const { data: latestObservationData, isPending: isLatestObsvLoading } = useQuery({
    queryKey: ['latest_observation', params],
    queryFn: () => getLatestObservation(locationId!),
    enabled: !!locationData?.location_id
  });

  const latLong = formatLatLong(locationData?.location || "")
  const { data: closestSpots, isPending: isSpotsPending } = useNearbySpots(latLong[0] || undefined, latLong[1] || undefined)

  // Buoys with no spots within the nearby radius are noindex (the build applies
  // the same rule). useNearbySpots swallows errors into [], so use a separate
  // query that surfaces them: only a definite "no spots" noindexes. The API
  // answers 404 when no spot is within range, so a 404 means "none"; any other
  // error leaves the page indexable.
  const { data: spotsForIndexing, isSuccess: spotsLoaded } = useQuery({
    queryKey: ['buoy_index_spots', latLong[0], latLong[1]],
    queryFn: () =>
      getSurfSpotClosest(latLong[0], latLong[1]).catch((err: unknown) => {
        const status = (err as { response?: { status?: number } })?.response?.status
        if (status === 404) return []
        throw err
      }),
    enabled: !!latLong[0] && !!latLong[1],
    staleTime: 5 * 60 * 1000,
  })
  const noSpotsNearby = spotsLoaded && (spotsForIndexing?.length ?? 0) === 0

  const latestReading = Object.assign({}, ...(latestObservationData ?? []));
  // observed_at and is_stale are on the first entry
  const readingTime = latestObservationData?.[0]?.observed_at;
  const readingIsStale = latestObservationData?.[0]?.is_stale === true;
  const readingNote = readingTime
    ? readingIsStale
      ? `Last reading ${formatReadingAge(readingTime)} · buoy may be offline`
      : `Reading from ${formatReadingAge(readingTime)}`
    : 'Most recent buoy reading';

  const favorited = isFavorited(String(locationData?.location_id ?? ''), 'buoy');

  const handleFavoriteToggle = () => {
    if (!locationData) return;
    if (favorited) {
      removeFavorite(String(locationData.location_id), 'buoy');
    } else {
      const fav: Omit<Favorite, 'addedAt'> = {
        id: String(locationData.location_id),
        type: 'buoy',
        name: locationData.name,
        location: locationData.location,
      };
      addFavorite(fav);
    }
  };

  const metrics = [
    { label: 'Wave Height', value: latestReading.wave_height ?? latestReading.swell_height },
    { label: 'Period', value: latestReading.peak_period ?? latestReading.period },
    { label: 'Water Temp', value: latestReading.water_temp },
    { label: 'Air Temp', value: latestReading.air_temp },
  ];

  return (
    <>
      {locationData && (
        <>
          <SEO {...buoyMeta(locationData)} noindex={noSpotsNearby} />
          <BuoyStructuredData buoy={{ ...locationData, latitude: latLong[0], longitude: latLong[1] }} />
        </>
      )}
      {isLocationError ? <StaticFallback error={error} /> : !locationData ? <StaticPlaceholder /> : (
        <PageContainer maxWidth="XL" padding="MEDIUM" marginBottom={20}>

          {/* Page header */}
          <Box sx={{ mb: 2 }}>
            <Paper sx={{ p: 3.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
                <Box>
                  <Typography
                    sx={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.16em',
                      textTransform: 'none',
                      color: tokens.textTertiary,
                      mb: 0.5,
                    }}
                  >
                    Buoy Station
                  </Typography>
                  <Typography
                    component="h1"
                    sx={{
                      fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
                      fontWeight: 700,
                      fontSize: { xs: '36px', md: '52px' },
                      letterSpacing: '-0.03em',
                      lineHeight: 0.95,
                      color: theme.palette.text.primary,
                    }}
                  >
                    {locationData ? buoyLabel(locationData) : '—'}
                  </Typography>
                </Box>

                {locationData && (
                  <Button
                    variant={favorited ? 'contained' : 'outlined'}
                    size="small"
                    startIcon={favorited ? <FavoriteIcon /> : <FavoriteBorderIcon />}
                    onClick={handleFavoriteToggle}
                    sx={{
                      borderRadius: '999px',
                      px: 2,
                      py: 0.75,
                      fontWeight: 600,
                      fontSize: '0.875rem',
                      flexShrink: 0,
                    }}
                  >
                    {favorited ? 'Saved' : 'Save'}
                  </Button>
                )}
              </Box>

              {/* Meta chips */}
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {locationData?.description && (
                  <Chip
                    label={locationData.description}
                    size="small"
                    sx={{ backgroundColor: tokens.bgSoft, color: theme.palette.text.secondary, fontSize: '0.75rem' }}
                  />
                )}
                {locationData?.location?.split("(")[0]?.trim() && (
                  <Chip
                    label={locationData.location.split("(")[0].trim()}
                    size="small"
                    sx={{ backgroundColor: tokens.bgSoft, color: theme.palette.text.secondary, fontSize: '0.75rem' }}
                  />
                )}
                {locationData?.url && (
                  <Chip
                    component="a"
                    label="More info ↗"
                    href={locationData.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    clickable
                    size="small"
                    sx={{ backgroundColor: tokens.bgSoft, color: theme.palette.text.secondary, fontSize: '0.75rem' }}
                  />
                )}
              </Box>
            </Paper>
          </Box>

          {/* Latest observation */}
          <Box sx={{ mb: 2 }}>
            <Paper sx={{ p: 3.5 }}>
              <Box sx={{ mb: 2.5 }}>
                <Typography
                  sx={{
                    fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
                    fontWeight: 700,
                    fontSize: '1.125rem',
                    letterSpacing: '-0.02em',
                  }}
                >
                  Latest Observation
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: theme.palette.text.secondary, mt: 0.25 }}>
                  {readingNote}
                </Typography>
              </Box>
              <Divider sx={{ mb: 2.5, borderColor: tokens.rule }} />
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                {metrics.map((m) => (
                  <MetricTile
                    key={m.label}
                    label={m.label}
                    value={m.value}
                    isLoading={isLatestObsvLoading}
                    bgColor={tokens.bgSoft}
                    textTertiary={tokens.textTertiary}
                    accentColor={tokens.accentDark}
                  />
                ))}
              </Box>
            </Paper>
          </Box>

          {/* Monthly averages; prerender-content.js renders the same text and table */}
          {locationData && (
            <Box sx={{ mb: 2 }}>
              <BuoyClimate buoy={locationData} />
            </Box>
          )}

          {/* Nearby spots; prerender-content.js renders the same list */}
          <Box sx={{ mb: 2, minHeight: isSpotsPending ? { xs: 440, md: 320 } : undefined }}>
            <NearbyPlaces
              title={NEARBY_TEXT.buoyTitle}
              subtitle={NEARBY_TEXT.subtitle}
              groups={[
                {
                  heading: NEARBY_TEXT.spots,
                  places: (closestSpots ?? []).slice(0, NEARBY_SPOTS_LIMIT).map((spot) => ({
                    key: spot.id,
                    label: cleanName(spot.name),
                    to: `/${spotPath(spot)}`,
                    distance: spot.distance ?? 0,
                  })),
                },
              ]}
            />
          </Box>

          {/* Map */}
          {locationData?.location && latLong[0] && (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', mb: 2.5 }}>
                <Box>
                  <Typography
                    sx={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.16em',
                      textTransform: 'none',
                      color: tokens.textTertiary,
                      mb: 0.5,
                    }}
                  >
                    Location
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
                      fontWeight: 700,
                      fontSize: '2.25rem',
                      letterSpacing: '-0.025em',
                      lineHeight: 1.05,
                    }}
                  >
                    Explore
                  </Typography>
                </Box>
                <Button
                  variant="outlined"
                  size="small"
                  href={`https://www.google.com/maps?q=${latLong[0]},${latLong[1]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{
                    borderRadius: '999px',
                    px: 2,
                    fontWeight: 600,
                    fontSize: '0.875rem',
                  }}
                >
                  Open in map ↗
                </Button>
              </Box>
              <LazySingleMap lat={latLong[0]} lng={latLong[1]} zoom={8} />
            </Box>
          )}

        </PageContainer>
      )}
    </>
  )
}

export default LocationsPage
