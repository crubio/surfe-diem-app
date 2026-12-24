import sharks from "assets/sharks1.jpg";
import { useQuery } from "@tanstack/react-query";
import { getLocations, getSurfSpots, getSurfSpotClosest } from "@features/locations/api/locations";
import { SEO, LocationPrompt, MetricTile, PageContainer } from "components";
import { Helmet } from "react-helmet-async";
import { Box, Typography, useTheme } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { ApiResponse } from "types/api";
import { Spot, Buoy } from "types/core";
import { FavoritesList } from "../components/favorites/favorites-list";
import { orderBy } from "lodash";
import { useEffect } from "react";
import { trackPageView, trackInteraction } from "utils/analytics";
import { getHomePageVariation } from "utils/ab-testing";
import { getBatchRecommendationsFromAPI } from "utils/conditions";
import { formatLocationTime } from "utils/timezone";
import { getDisplaySwell, getSwellPowerBand } from "utils/swell-power";
import { SwellPowerInfo } from "@features/conditions";
import { useCurrentTide } from "hooks";
import { HomeSection } from "@features/home/home-section";
import { Picks, PicksSkeleton } from "@features/home/picks";
import { useColorMode } from "../providers/theme-provider";
import { colorTokens } from "config/theme";
import { spotDetails } from "utils/lineup";
import { groupPicks } from "utils/picks";
import { AskHero } from "@features/ask";
import SearchCard from "@features/cards/search-select";
import { useGeolocationStore, useUserLocation } from "../stores/geolocation-store";
import { formatTemperature } from "utils/formatting";
import { getWaterTempComfortLevel } from "utils/water-temp";
import { STATIC_PAGES, homeJsonLd } from "config/seo-meta";


const DashboardHome = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const { mode } = useColorMode();
  const variation = getHomePageVariation();
  // Track page view on mount
  useEffect(() => {
    trackPageView(variation, 'dashboard-home');
  }, [variation]);

  const {location} = useUserLocation();

  useEffect(() => {
    useGeolocationStore.getState();
    if (useGeolocationStore.getState().location === undefined && !useGeolocationStore.getState().isLoading) {
      useGeolocationStore.getState().requestGeolocation();
    }
  }, []);

  // List of all location metadata
  const {data: buoysResponse, isPending: isBuoysPending} = useQuery<ApiResponse<Buoy[]>>({
    queryKey: ['locations'],
    queryFn: async () => getLocations()
  });
  
  const buoys = buoysResponse?.status === 'success' ? buoysResponse.data : [];
  
  // List of all surf spots metadata
  const {data: spotsResponse, isPending: isSpotsPending} = useQuery<ApiResponse<Spot[]>>({
    queryKey: ['spots'],
    queryFn: async () => getSurfSpots()
  });
  
  const spots = spotsResponse?.status === 'success' ? spotsResponse.data : [];
  
  // Users geolocation from Zustand store
  const coordinates = location?.coordinates;

  // List of closest spots to user's geolocation if available
  const {data: closestSpots, isLoading: isClosestSpotsLoading } = useQuery({
    queryKey: ['closest_spots', coordinates?.latitude, coordinates?.longitude],
    queryFn: () => getSurfSpotClosest(coordinates!.latitude, coordinates!.longitude),
    enabled: !!coordinates?.latitude && !!coordinates?.longitude,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  // Get batch conditions from nearby spots — one call backs the recommendation
  // cards AND the "closest to you" / "primary swell" cards below (bySpotId).
  const {data: batchRecommendations, isLoading: isBatchLoading} = useQuery({
    queryKey: ['batch_recommendations', closestSpots?.map(s => s.id).join(',')],
    queryFn: () => getBatchRecommendationsFromAPI(closestSpots!.map(spot => ({
      ...spot,
      distance: spot.distance ? `${spot.distance} miles` : undefined
    }))),
    enabled: !!closestSpots && closestSpots.length > 0,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  })

  // Current tide near the user; station-local times read in the closest spot's zone
  const currentTide = useCurrentTide(coordinates?.latitude, coordinates?.longitude, closestSpots?.[0]?.timezone);

  // Closest spot's raw conditions, from the same batch call
  const closestSpotRawConditions = closestSpots?.[0]
    ? batchRecommendations?.bySpotId[closestSpots[0].id]?.conditions
    : undefined;
  // Buoy-only (°C); null when the closest spot's nearest buoy doesn't report it
  const waterTempC = closestSpotRawConditions?.water_temperature ?? null;

  // NWS primary swell, else the buoy's (same order the API used for swell power)
  const displaySwell = closestSpotRawConditions ? getDisplaySwell(closestSpotRawConditions) : null;
  const closestSwellPower = closestSpotRawConditions?.swell_power ?? null;
  // "Measured at buoy 46211 · 2:56 PM PDT" when the swell shown is a buoy reading
  const closestSwellAttribution = displaySwell?.station
    ? `Measured at buoy ${displaySwell.station}${
        displaySwell.observedAt && closestSpots?.[0]
          ? ` · ${formatLocationTime(displaySwell.observedAt, closestSpots[0].timezone)}`
          : ''
      }`
    : null;
  
  // Navigation functions with tracking
  const goToBuoyPage = (location_id: string) => {
    trackInteraction(variation, 'buoy_click', { location_id });
    navigate(`/location/${location_id}`);
  };

  const goToSpotPage = (spot_id: string) => {
    const spot = spots?.find((s: Spot) => s.id.toString() === spot_id);
    trackInteraction(variation, 'spot_click', { spot_id, spot_name: spot?.name });
    if (spot?.slug) {
      navigate(`/spot/${spot.slug}`);
    } else {
      navigate(`/spot/${spot_id}`);
    }
  };

  const isNearbyLoading = isBatchLoading || isClosestSpotsLoading;
  const picks = groupPicks([
    { title: 'Best right now', spot: batchRecommendations?.bestConditions },
    { title: 'Closest to you', spot: closestSpots?.[0] && batchRecommendations?.bySpotId[closestSpots[0].id]?.conditionResult },
    { title: 'Cleanest', spot: batchRecommendations?.cleanestConditions },
    { title: 'Most powerful', spot: batchRecommendations?.mostPowerful },
  ]);
  const closestDetails = spotDetails(closestSpotRawConditions);
  const tokens = colorTokens[mode];
  const tileColors = { bgColor: tokens.bgSoft, textTertiary: tokens.textTertiary, accentColor: theme.palette.primary.main, textSecondary: theme.palette.text.secondary };

  return (
    <>
      <SEO {...STATIC_PAGES.home} />
      <Helmet>
        {homeJsonLd().map((item, i) => (
          <script key={i} type="application/ld+json">{JSON.stringify(item)}</script>
        ))}
      </Helmet>
      
      {/* Hero Section */}
      <AskHero image={sharks} />

      {/* My lineup sits flush under the hero, outside the padded page container */}
      <FavoritesList
        spots={spots}
        buoys={buoys}
        nearbySpots={closestSpots}
        isNearbyLoading={isClosestSpotsLoading}
        onTrack={(interaction, metadata) => trackInteraction(variation, interaction, metadata)}
      />

      <PageContainer
        maxWidth="XL"
        padding="MEDIUM"
        marginTop={{ xs: 1, sm: 0 }}
      >
        <HomeSection title="Today's picks" subtitle={location?.address ? `Near ${location.address}` : undefined}>
          {!coordinates ? (
            <LocationPrompt />
          ) : isNearbyLoading ? (
            <PicksSkeleton />
          ) : picks.length > 0 ? (
            <Picks picks={picks} conditionsFor={(id) => batchRecommendations?.bySpotId[id]?.conditions} />
          ) : (
            <Typography color="text.secondary">No conditions available near you right now.</Typography>
          )}
        </HomeSection>

        {coordinates && (
          <HomeSection title="Conditions near you" subtitle={closestSpots?.[0] ? `At ${closestSpots[0].name}, your closest spot` : undefined}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
              <MetricTile
                {...tileColors}
                label="Primary swell"
                isLoading={isNearbyLoading}
                reserveSub
                value={closestDetails.reading ? `${closestDetails.reading.heightFt.toFixed(1)} ft` : null}
                sub={closestDetails.reading ? [
                  closestDetails.reading.periodS != null && `${Math.round(closestDetails.reading.periodS)}s`,
                  closestDetails.reading.direction && `from ${closestDetails.reading.direction}`,
                ].filter(Boolean).join(' ') + (closestSwellAttribution ? `. ${closestSwellAttribution}` : '') : undefined}
              />
              <MetricTile
                {...tileColors}
                label="Swell power"
                isLoading={isNearbyLoading}
                reserveSub
                value={getSwellPowerBand(closestSwellPower)?.label}
                info={
                  <SwellPowerInfo
                    power={closestSwellPower}
                    heightM={displaySwell?.heightM}
                    periodS={displaySwell?.periodS}
                    totalPower={closestSpotRawConditions?.total_power}
                  />
                }
                sub={closestSwellPower != null ? `Index ${Math.round(closestSwellPower).toLocaleString('en-US')}` : undefined}
              />
              <MetricTile
                {...tileColors}
                label="Current tide"
                isLoading={currentTide.isLoading}
                reserveSub
                value={currentTide.height != null ? `${currentTide.height.toFixed(1)} ft` : null}
                sub={currentTide.height != null && currentTide.station
                  ? `${currentTide.isPredicted ? 'Predicted' : 'Measured'} at ${currentTide.station.name}, ${currentTide.time}`
                  : undefined}
              />
              <MetricTile
                {...tileColors}
                label="Water temperature"
                isLoading={isNearbyLoading}
                reserveSub
                value={waterTempC != null ? formatTemperature(waterTempC) : null}
                sub={waterTempC != null ? getWaterTempComfortLevel(waterTempC) : undefined}
              />
            </Box>
          </HomeSection>
        )}

        <HomeSection title="Find a spot or buoy">
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
            <SearchCard
              label="Surf spots"
              items={spots ? orderBy(spots, ["subregion_name", "name"], ["asc"]) : []}
              selectValueKey="id"
              doOnSelect={goToSpotPage}
              type="spot"
              placeholder="Search surf spots..."
              isLoading={isSpotsPending}
            />
            <SearchCard
              label="Buoys"
              items={buoys && buoys.length > 0 ? orderBy(buoys, ["name"], ["asc"]) : []}
              selectValueKey="location_id"
              doOnSelect={goToBuoyPage}
              type="buoy"
              placeholder="Search buoys..."
              isLoading={isBuoysPending}
            />
          </Box>
        </HomeSection>

      </PageContainer>
    </>
  );
};

export default DashboardHome; 