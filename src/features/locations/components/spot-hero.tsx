import { Box, Button, Chip, Typography, useTheme } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { regionPath, regionSlug } from 'config/seo-meta';
import { Favorite as FavoriteIcon, FavoriteBorder as FavoriteBorderIcon } from '@mui/icons-material';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { useFavorites } from 'providers/favorites-provider';
import { colorTokens } from 'config/theme';
import { useColorMode } from 'providers/theme-provider';
import { getEnhancedConditionScore } from 'utils/conditions';
import { formatCoordinates } from 'utils/formatting';
import { getForecastHeightSeries } from '@features/forecasts/utils/forecast-height-series';
import type { ParsedNWSCurrent, NWSHourlyPoint } from 'utils/nws-parser';
import type { Favorite } from 'types';

interface SpotHeroProps {
  spotId: number;
  spotName: string;
  subregionName: string;
  latitude: number;
  longitude: number;
  timezone: string;
  current: ParsedNWSCurrent | null;
  hourly: NWSHourlyPoint[];
}

const SpotHero = ({
  spotId,
  spotName,
  subregionName,
  latitude,
  longitude,
  timezone,
  current,
  hourly,
}: SpotHeroProps) => {
  const theme = useTheme();
  const { mode } = useColorMode();
  const tokens = colorTokens[mode];
  const { isFavorited, addFavorite, removeFavorite } = useFavorites();

  const favorited = isFavorited(String(spotId), 'spot');

  const handleFavoriteToggle = () => {
    if (favorited) {
      removeFavorite(String(spotId), 'spot');
    } else {
      const fav: Omit<Favorite, 'addedAt'> = {
        id: String(spotId),
        type: 'spot',
        name: spotName,
        subregion_name: subregionName,
        latitude,
        longitude,
      };
      addFavorite(fav);
    }
  };

  // Decorative background: same series the forecast chart uses
  const series = getForecastHeightSeries(hourly);
  const chartData = hourly.slice(0, 72).map((pt, i) => ({
    i,
    primary: (series === 'combined' ? pt.waveHeightFt : pt.primarySwellHeightFt) ?? 0,
    secondary: series === 'combined' ? 0 : pt.secondarySwellHeightFt ?? 0,
  }));

  // Rating chip only when NWS has primary swell right now; otherwise it would
  // rate a 0 ft swell (wave-height-only grids, empty forecast runs)
  const conditionScore = current?.primary_swell_height
    ? getEnhancedConditionScore({
        waveHeight: current.primary_swell_height,
        swellPeriod: current.primary_swell_period || undefined,
      })
    : null;


  return (
    <Box
      sx={{
        height: { xs: 'auto', md: '360px' },
        overflow: 'hidden',
        position: 'relative',
        background: `linear-gradient(180deg, ${theme.palette.primary.dark} 0%, #051218 100%)`,
      }}
    >
      {/* Background chart */}
      <Box sx={{ position: 'absolute', inset: 0, opacity: 0.55 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="heroGradientPrimary" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.palette.primary.light} stopOpacity={0.45} />
                <stop offset="100%" stopColor={theme.palette.primary.light} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="heroGradientSecondary" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={tokens.secondarySwellColor} stopOpacity={0.3} />
                <stop offset="100%" stopColor={tokens.secondarySwellColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="i" hide />
            <YAxis hide />
            <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="rgba(255,255,255,0.06)" />
            <ReferenceLine x={0} stroke={theme.palette.primary.light} strokeDasharray="4 4" strokeOpacity={0.7} />
            <Area
              type="basis"
              dataKey="primary"
              stroke={theme.palette.primary.light}
              strokeWidth={2.5}
              fill="url(#heroGradientPrimary)"
              dot={false}
              isAnimationActive={false}
            />
            <Area
              type="basis"
              dataKey="secondary"
              stroke={tokens.secondarySwellColor}
              strokeWidth={2}
              strokeOpacity={0.8}
              fill="url(#heroGradientSecondary)"
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>

      {/* Left darkening gradient */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(90deg, rgba(5,18,24,0.72) 0%, transparent 60%)',
          pointerEvents: 'none',
        }}
      />

      {/* Foreground content */}
      <Box
        sx={{
          position: 'relative',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: { xs: '24px', md: '32px 48px' },
        }}
      >
        {/* Top row: save button pinned top-right */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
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
              ...(favorited ? {
                backgroundColor: theme.palette.primary.main,
                color: 'white',
                '&:hover': { backgroundColor: theme.palette.primary.dark },
              } : {
                borderColor: theme.palette.primary.light,
                color: theme.palette.primary.light,
                '&:hover': {
                  borderColor: theme.palette.primary.main,
                  backgroundColor: 'rgba(30,214,230,0.08)',
                },
              }),
            }}
          >
            {favorited ? 'Saved' : 'Save'}
          </Button>
        </Box>

        {/* Bottom: condition chip + spot name + readout + meta pills */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {/* Reserve the chip's height until the forecast arrives, so the title doesn't jump */}
          {!current && <Box sx={{ height: 24 }} aria-hidden="true" />}
          {conditionScore && (
            <Box>
              <Chip
                label={conditionScore.label}
                size="small"
                sx={{
                  backgroundColor: theme.palette[conditionScore.color]?.main ?? theme.palette.info.main,
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                }}
              />
            </Box>
          )}

          <Typography
            component="h1"
            sx={{
              fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
              fontWeight: 700,
              fontSize: { xs: '48px', md: '72px', lg: '84px' },
              lineHeight: 0.94,
              letterSpacing: '-0.035em',
              color: 'white',
            }}
          >
            {spotName}
          </Typography>

          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {[formatCoordinates(latitude, longitude), subregionName, timezone].map((label) => (
              <Chip
                key={label}
                label={label}
                size="small"
                // The region chip links to its region page (the static breadcrumb links there too)
                {...(label === subregionName && regionSlug(subregionName)
                  ? { component: RouterLink, to: `/${regionPath({ slug: regionSlug(subregionName) })}`, clickable: true }
                  : {})}
                sx={{
                  backgroundColor: tokens.bgSoft,
                  color: theme.palette.text.secondary,
                  fontSize: '0.75rem',
                  fontWeight: 500,
                }}
              />
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default SpotHero;
