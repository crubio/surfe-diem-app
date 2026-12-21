import { useMemo } from 'react';
import { Box, Paper, Typography, useTheme } from '@mui/material';
import { LinkRouter, PageContainer, SEO, StaticFallback, StaticPlaceholder } from 'components';
import { useRegions } from 'hooks';
import { useColorMode } from 'providers/theme-provider';
import { colorTokens } from 'config/theme';
import { BUOYS_TEXT, STATIC_PAGES, buoyLabel, buoyPath, regionPath } from 'config/seo-meta';

const BuoysPage = () => {
  const theme = useTheme();
  const { mode } = useColorMode();
  const tokens = colorTokens[mode];
  const { data, isLoading, isError, error } = useRegions();

  const groups = useMemo(() => {
    if (!data) return [];
    const { regions, buoys, assignments } = data;
    return regions
      .map((region) => ({
        region,
        buoys: buoys
          .filter((b) => assignments.get(b.location_id) === region.slug)
          .sort((a, b) => buoyLabel(a).localeCompare(buoyLabel(b))),
      }))
      .filter((group) => group.buoys.length > 0);
  }, [data]);

  return (
    <>
      <SEO {...STATIC_PAGES.buoys} />
      {isError ? (
        <StaticFallback error={error} />
      ) : isLoading || !data ? (
        <StaticPlaceholder />
      ) : (
        <PageContainer maxWidth="XL" padding="MEDIUM" marginBottom={20}>
          <Paper sx={{ p: 3.5, mb: 3 }}>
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
              {BUOYS_TEXT.heading}
            </Typography>
            <Typography sx={{ fontSize: '0.875rem', color: theme.palette.text.secondary }}>
              {BUOYS_TEXT.intro(data.assignments.size)}
            </Typography>
          </Paper>

          {groups.map(({ region, buoys }) => (
            <Box key={region.slug} sx={{ mb: 4 }}>
              <Typography component="h2" sx={{ fontFamily: '"Bricolage Grotesque", Inter, sans-serif', fontWeight: 700, fontSize: { xs: '16px', sm: '18px' }, letterSpacing: '-0.01em', mb: 1.5 }}>
                <LinkRouter to={`/${regionPath(region)}`} color="inherit" underline="hover">
                  {region.name}
                </LinkRouter>
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1, sm: 1.5 } }}>
                {buoys.map((buoy) => (
                  <LinkRouter key={buoy.location_id} to={`/${buoyPath(buoy)}`} underline="none">
                    <Box
                      sx={{
                        px: 2,
                        py: 1.25,
                        borderRadius: '12px',
                        backgroundColor: tokens.bgSoft,
                        border: `1px solid ${tokens.rule}`,
                        '&:hover': { borderColor: tokens.ruleHi, backgroundColor: theme.palette.action.hover },
                      }}
                    >
                      <Typography sx={{ fontSize: { xs: '0.875rem', sm: '0.9375rem' }, fontWeight: 500, color: theme.palette.text.primary }}>
                        {buoyLabel(buoy)}
                      </Typography>
                    </Box>
                  </LinkRouter>
                ))}
              </Box>
            </Box>
          ))}
        </PageContainer>
      )}
    </>
  );
};

export default BuoysPage;
