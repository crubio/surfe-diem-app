/**
 * Captures the prerendered #root HTML (and the URL it was rendered for) at
 * module load, before React's createRoot replaces it. Used to keep the static
 * page content visible when the live API fails.
 */
const hasDom = typeof document !== 'undefined' && typeof window !== 'undefined';

const capturedHtml: string = hasDom ? (document.getElementById('root')?.innerHTML ?? '').trim() : '';
const capturedPath: string = hasDom ? window.location.pathname : '';

const normalise = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname) || '/';

/** Static HTML belongs to the initial URL only, never to pages reached by client-side navigation */
export const getStaticContentFor = (pathname: string): string | null => {
  if (!capturedHtml || !capturedPath) return null;
  return normalise(pathname) === normalise(capturedPath) ? capturedHtml : null;
};
