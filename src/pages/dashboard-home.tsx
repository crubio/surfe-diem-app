import sharks from "assets/sharks1.jpg";
import { useQuery } from "@tanstack/react-query";
import { getLocations, getSurfSpots, getSurfSpotClosest } from "@features/locations/api/locations";
import { SEO, LocationPrompt, PageContainer } from "components";
import { Helmet } from "react-helmet-async";
import { Box, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { ApiResponse } from "types/api";
import { Spot, Buoy } from "types/core";
import { FavoritesList } from "../components/favorites/favorites-list";
import { useEffect, useMemo } from "react";
import { trackPageView, trackInteraction } from "utils/analytics";
import { getHomePageVariation } from "utils/ab-testing";
import { getBatchRecommendationsFromAPI } from "utils/conditions";
import { formatLocationTime } from "utils/timezone";
import { getDisplaySwell, getSwellPowerBand } from "utils/swell-power";
import { SwellPowerInfo } from "@features/conditions";
import { useCurrentTide, useNearbyBuoys } from "hooks";
import { HomeSection } from "@features/home/home-section";
import { CardNote, CardTag, CardValue, HomeCard, HomeCardSkeleton } from "@features/home/home-card";
import { Picks } from "@features/home/picks";
import { Rating } from "components/common/rating";
import { SwellReading } from "components/common/swell-reading";
import { getSwellQualityDescription } from "utils/swell";
import { goToSpotPage as goToSpotPath } from "utils/routing";
import { spotDetails } from "utils/lineup";
import { AskHero } from "@features/ask";
import { PlaceSearch } from "@features/home/place-search";
import { useGeolocationStore, useUserLocation } from "../stores/geolocation-store";
import { formatTemperature } from "utils/formatting";
import { getWaterTempComfortLevel, getWaterTempQualityDescription } from "utils/water-temp";
import type { PlaceOption } from "utils/place-search";
import { STATIC_PAGES, buoyPlace, homeJsonLd } from "config/seo-meta";


const spotOption = (spot: Spot): PlaceOption => ({ id: String(spot.id), name: spot.name, detail: spot.subregion_name ?? '' });
const buoyOption = (buoy: { location_id: string; name: string }): PlaceOption => ({
  id: buoy.location_id,
  name: buoyPlace(buoy) || `Buoy ${buoy.location_id}`,
  detail: `Buoy ${buoy.location_id}`,
});

const DashboardHome = () => {
  const navigate = useNavigate();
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
  const {data: buoysResponse, isPending: isBuoysPending, refetch: refetchBuoys} = useQuery<ApiResponse<Buoy[]>>({
    queryKey: ['locations'],
    queryFn: async () => getLocations()
  });
  
  const buoys = buoysResponse?.status === 'success' ? buoysResponse.data : [];
  
  // Every surf spot. The API returns 500 unless given a limit; same key and request as /spots.
  const {data: spotsResponse, isPending: isSpotsPending, refetch: refetchSpots} = useQuery<ApiResponse<Spot[]>>({
    queryKey: ['surf_spots'],
    queryFn: async () => getSurfSpots({ limit: 5000 })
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

  const {data: closestBuoys} = useNearbyBuoys(coordinates?.latitude, coordinates?.longitude);

  // Options for the "Find a spot or buoy" fields
  const spotOptions = useMemo(() => (spotsResponse?.data ?? []).map(spotOption), [spotsResponse]);
  const buoyOptions = useMemo(() => (buoysResponse?.data ?? []).map(buoyOption), [buoysResponse]);

  // Get batch conditions from nearby spots — one call backs the recommendation
  // cards AND the "closest to you" / "primary swell" cards below (bySpotId).
  const {data: batchRecommendations, isLoading: isBatchLoading, isError: isBatchError} = useQuery({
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
  const picks = [
    { title: 'Best right now', spot: batchRecommendations?.bestConditions },
    { title: 'Closest to you', spot: closestSpots?.[0] && batchRecommendations?.bySpotId[closestSpots[0].id]?.conditionResult },
    { title: 'Cleanest conditions', spot: batchRecommendations?.cleanestConditions },
  ];
  const mostPowerful = batchRecommendations?.mostPowerful;
  const mostPowerfulDetails = spotDetails(mostPowerful ? batchRecommendations?.bySpotId[mostPowerful.spotId]?.conditions : null);
  const noReading = isBatchError ? "Conditions didn't load" : 'No reading right now';
  const closestDetails = spotDetails(closestSpotRawConditions);
  const closestSwellPowerBand = getSwellPowerBand(closestSwellPower);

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
          ) : (
            <Picks isLoading={isNearbyLoading} hasFailed={isBatchError} picks={picks} conditionsFor={(id) => batchRecommendations?.bySpotId[id]?.conditions} />
          )}
        </HomeSection>

        {coordinates && (
          <HomeSection title="Near your location" subtitle={closestSpots?.[0] ? `At ${closestSpots[0].name}, your closest spot` : undefined}>
            <Box
              sx={{
                display: 'grid', gap: 2,
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
              }}
            >
              {isNearbyLoading ? <HomeCardSkeleton rows={3} /> : (
                <HomeCard title="Primary swell">
                  {closestDetails.reading ? <SwellReading reading={closestDetails.reading} size="medium" /> : <><CardValue value={null} /><CardNote>{noReading}</CardNote></>}
                  {closestDetails.reading?.periodS != null && <CardNote>{getSwellQualityDescription(closestDetails.reading.periodS)}</CardNote>}
                  {closestSwellPowerBand && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <CardNote>{closestSwellPowerBand.label} swell power, {Math.round(closestSwellPower ?? 0).toLocaleString('en-US')}</CardNote>
                      <SwellPowerInfo
                        power={closestSwellPower}
                        heightM={displaySwell?.heightM}
                        periodS={displaySwell?.periodS}
                        totalPower={closestSpotRawConditions?.total_power}
                      />
                    </Box>
                  )}
                  {closestSwellAttribution && <CardNote>{closestSwellAttribution}</CardNote>}
                </HomeCard>
              )}

              {currentTide.isLoading ? <HomeCardSkeleton rows={2} /> : (
                <HomeCard title="Current tide">
                  <CardValue value={currentTide.height != null ? `${currentTide.height.toFixed(1)} ft` : null} />
                  {currentTide.height != null && currentTide.station ? (
                    <CardNote>
                      {currentTide.isPredicted ? 'Predicted for' : 'Measured at'} {currentTide.station.name} ({currentTide.station.station_id}), {currentTide.time}
                    </CardNote>
                  ) : (
                    <CardNote>No tide station nearby is reporting</CardNote>
                  )}
                </HomeCard>
              )}

              {isNearbyLoading ? <HomeCardSkeleton rows={2} /> : (
                <HomeCard title="Water temperature" tag={waterTempC != null && <CardTag>{getWaterTempQualityDescription(waterTempC)}</CardTag>}>
                  <CardValue value={waterTempC != null ? formatTemperature(waterTempC) : null} />
                  <CardNote>
                    {waterTempC != null && closestSpots?.[0]
                      ? `${getWaterTempComfortLevel(waterTempC)}, from the nearest buoy to ${closestSpots[0].name}`
                      : isBatchError ? noReading : 'No buoy nearby is reporting'}
                  </CardNote>
                </HomeCard>
              )}

              {isNearbyLoading ? <HomeCardSkeleton rows={3} /> : (
                <HomeCard
                  title="Most powerful swell"
                  to={mostPowerful ? goToSpotPath(mostPowerful.spotId, mostPowerful.slug) : undefined}
                  tag={mostPowerfulDetails.score && <Rating score={mostPowerfulDetails.score} />}
                >
                  {mostPowerfulDetails.reading ? <SwellReading reading={mostPowerfulDetails.reading} size="medium" asRange /> : <><CardValue value={null} /><CardNote>{noReading}</CardNote></>}
                  {mostPowerful && (
                    <>
                      <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{mostPowerful.spot}</Typography>
                      <CardNote>
                        {[`${getSwellPowerBand(mostPowerful.swellPower)?.label ?? 'Unknown'} swell power`, mostPowerfulDetails.detail?.replace('Wind', 'wind')].filter(Boolean).join(', ')}
                      </CardNote>
                    </>
                  )}
                </HomeCard>
              )}
            </Box>
          </HomeSection>
        )}

        <HomeSection title="Find a spot or buoy">
          <Box sx={{ display: 'grid', columnGap: 3, rowGap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
            <PlaceSearch
              label="Surf spots"
              placeholder="Spot or region, like Santa Cruz"
              noun="spots"
              options={spotOptions}
              nearby={closestSpots?.slice(0, 5).map(spotOption)}
              onSelect={goToSpotPage}
              browse={{ to: '/spots', label: 'Browse all spots by region' }}
              isLoading={isSpotsPending}
              hasFailed={spotsResponse?.status === 'error'}
              onRetry={refetchSpots}
            />
            <PlaceSearch
              label="Buoys"
              placeholder="Place or station number, like 46042"
              noun="buoys"
              options={buoyOptions}
              nearby={closestBuoys?.slice(0, 5).map(buoyOption)}
              onSelect={goToBuoyPage}
              browse={{ to: '/buoys', label: 'Browse buoys by region' }}
              isLoading={isBuoysPending}
              hasFailed={buoysResponse?.status === 'error'}
              onRetry={refetchBuoys}
            />
          </Box>
        </HomeSection>

      </PageContainer>
    </>
  );
};

export default DashboardHome; 