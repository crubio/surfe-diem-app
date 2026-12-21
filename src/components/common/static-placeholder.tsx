import { useLocation } from 'react-router-dom';
import { PageSkeleton } from './page-skeleton';
import { getStaticContentFor } from 'utils/static-content';

/**
 * Loading state that keeps the prerendered page on screen. On the URL the page
 * first loaded on, it shows the saved static HTML (the same text Google and
 * visitors already saw), so React doesn't swap the page for a spinner and back,
 * which hurt LCP and layout shift. After client-side navigation there is no
 * saved HTML for the new URL, so it shows a generic page skeleton.
 */
const StaticPlaceholder = () => {
  const { pathname } = useLocation();
  const html = getStaticContentFor(pathname);
  if (!html) return <PageSkeleton />;
  // Safe: this HTML is our own build output (escaped at build time by prerender), not user input
  // minHeight keeps the footer below the fold until the real page replaces this
  return <div style={{ minHeight: '100vh' }} dangerouslySetInnerHTML={{ __html: html }} />;
};

export default StaticPlaceholder;
