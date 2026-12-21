import { Box, Breadcrumbs, Divider, Paper, Typography, useTheme } from '@mui/material';
import { Helmet } from 'react-helmet-async';
import { useParams } from 'react-router-dom';
import { LinkRouter, PageContainer, RegionStructuredData, SEO, StaticFallback, StaticPlaceholder } from 'components';
import ErrorPage from 'pages/error';
import { useClimatology, useRegions } from 'hooks';
import { useColorMode } from 'providers/theme-provider';
import { colorTokens } from 'config/theme';
import {
  REGION_TEXT,
  SEASON_TEXT,
  buoyLabel,
  buoyPath,
  climatologyBuoy,
  cleanName,
  formatMiles,
  isIndexableRegion,
  nearbyRegions,
  regionBuoys,
  regionIntroSentences,
  regionMeta,
  regionPath,
  seasonSentences,
  seasonSummary,
  spotPath,
} from 'config/seo-meta';

const COVERAGE_LABEL = { full: 'Swell forecast', partial: 'Wave forecast' } as const;

const headingSx = {
  fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
  fontWeight: 700,
  fontSize: '1.125rem',
  letterSpacing: '-0.02em',
};

interface LinkItem {
  key: string | number;
  label: string;
  to: string;
  note: string;
}

const LinkSection = ({ title, items }: { title: string; items: LinkItem[] }) => {
  const { mode } = useColorMode();
  const tokens = colorTokens[mode];
  return (
    <Paper sx={{ p: 3.5, mb: 2 }}>
      <Typography component="h2" sx={headingSx}>
        {title}
      </Typography>
      <Divider sx={{ my: 1.5, borderColor: tokens.rule }} />
      <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
        {items.map((item) => (
          <Box
            component="li"
            key={item.key}
            sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.75, borderBottom: `1px solid ${tokens.rule}` }}
          >
            <LinkRouter
              to={item.to}
              sx={{ fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
            >
              {item.label}
            </LinkRouter>
            <Typography component="span" sx={{ fontSize: '0.75rem', color: tokens.textTertiary, whiteSpace: 'nowrap' }}>
              {item.note}
            </Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
};

const RegionPage = () => {
  const { regionSlug } = useParams();
  const theme = useTheme();
  const { mode } = useColorMode();
  const tokens = colorTokens[mode];
  const { data, isLoading, isError, error } = useRegions();
  const { data: climatology } = useClimatology();

  if (isError) return <StaticFallback error={error} />;
  if (isLoading || !data) return <StaticPlaceholder />;

  const { regions, buoys, assignments } = data;
  const region = regions.find((r) => r.slug === regionSlug);

  if (!region) {
    return (
      <>
        <Helmet>
          <meta name="robots" content="noindex,follow" />
        </Helmet>
        <ErrorPage error={{ statusText: 'Region not found' }} />
      </>
    );
  }

  const climate = climatologyBuoy(buoys, region.latitude, region.longitude, climatology);
  const summary = climate ? seasonSummary(climate.months) : null;
  const season =
    climate && summary ? seasonSentences(summary, { label: buoyLabel(climate), years: climate.years }).join(' ') : null;
  const nearbyBuoyList = regionBuoys(region, buoys, assignments);
  const nearby = nearbyRegions(region, regions);

  return (
    <>
      <SEO {...regionMeta(region)} noindex={!isIndexableRegion(region)} />
      <RegionStructuredData region={region} />
      <PageContainer maxWidth="XL" padding="MEDIUM" marginBottom={20}>
        <Breadcrumbs aria-label="breadcrumb" sx={{ mb: 2, fontSize: '0.875rem' }}>
          <LinkRouter to="/" underline="hover" color="inherit">
            Surfe Diem
          </LinkRouter>
          <LinkRouter to="/spots" underline="hover" color="inherit">
            Surf spots
          </LinkRouter>
          <Typography component="span" sx={{ fontSize: '0.875rem', color: tokens.textTertiary }}>
            {region.name}
          </Typography>
        </Breadcrumbs>

        <Paper sx={{ p: 3.5, mb: 2 }}>
          <Typography
            component="h1"
            sx={{
              fontFamily: '"Bricolage Grotesque", Inter, sans-serif',
              fontWeight: 700,
              fontSize: { xs: '32px', md: '48px' },
              letterSpacing: '-0.03em',
              lineHeight: 1,
              color: theme.palette.text.primary,
              mb: 2,
            }}
          >
            {region.name} Surf Report &amp; Forecast
          </Typography>
          <Typography sx={{ fontSize: '0.875rem', color: theme.palette.text.secondary }}>
            {regionIntroSentences(region).join(' ')}
          </Typography>
          {season && (
            <Box sx={{ mt: 2.5 }}>
              <Typography component="h2" sx={headingSx}>
                {SEASON_TEXT.spotTitle}
              </Typography>
              <Divider sx={{ my: 1.5, borderColor: tokens.rule }} />
              <Typography sx={{ fontSize: '0.875rem', color: theme.palette.text.secondary }}>{season}</Typography>
            </Box>
          )}
        </Paper>

        <LinkSection
          title={REGION_TEXT.spots}
          items={region.spots.map((spot) => ({
            key: spot.id,
            label: cleanName(spot.name),
            to: `/${spotPath(spot)}`,
            note: (spot.forecast && COVERAGE_LABEL[spot.forecast]) || 'Buoy data',
          }))}
        />
        {nearbyBuoyList.length > 0 && (
          <LinkSection
            title={REGION_TEXT.buoys}
            items={nearbyBuoyList.map((buoy) => ({
              key: buoy.location_id,
              label: buoyLabel(buoy),
              to: `/${buoyPath(buoy)}`,
              note: formatMiles(buoy.distance),
            }))}
          />
        )}
        {nearby.length > 0 && (
          <LinkSection
            title={REGION_TEXT.nearby}
            items={nearby.map((r) => ({
              key: r.slug,
              label: r.name,
              to: `/${regionPath(r)}`,
              note: formatMiles(r.distance),
            }))}
          />
        )}
      </PageContainer>
    </>
  );
};

export default RegionPage;
