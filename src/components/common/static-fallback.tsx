import { Alert, Container } from '@mui/material';
import { useLocation } from 'react-router-dom';
import ErrorPage from 'pages/error';
import { getStaticContentFor } from 'utils/static-content';

/** Shows the prerendered page content when live data fails; otherwise the error page */
const StaticFallback = ({ error }: { error: unknown }) => {
  const { pathname } = useLocation();
  const html = getStaticContentFor(pathname);

  if (!html) return <ErrorPage error={error} />;

  return (
    <Container maxWidth="xl" sx={{ mt: 2 }}>
      <Alert severity="warning" sx={{ mb: 2 }}>
        Live data is unavailable right now. Showing saved page info.
      </Alert>
      {/* Safe: this HTML is our own build output (escaped at build time by prerender), not user input */}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </Container>
  );
};

export default StaticFallback;
