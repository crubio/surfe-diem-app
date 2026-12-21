import { ErrorBoundary } from 'react-error-boundary';
import { ToastContainer } from 'react-toastify';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient, persistOptions } from 'lib/react-query';
import { RouterProvider } from "react-router-dom";
import { router } from 'routes'
import { FavoritesProvider } from './favorites-provider';
import { ThemeProvider, useColorMode } from './theme-provider';
import { HelmetProvider } from 'react-helmet-async';
import 'react-toastify/dist/ReactToastify.css';
import '/src/providers/app.css'

const ErrorFallback = () => {
  return(
    <div>App could not be loaded. Refresh the page.</div>
  )
}

const ToastWrapper = () => {
  const { mode } = useColorMode();
  return <ToastContainer theme={mode} />;
};

export const AppProvider = () => {
  return(
    <HelmetProvider>
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <ThemeProvider>
            <ToastWrapper />
            <FavoritesProvider>
              <RouterProvider router={router} />
            </FavoritesProvider>
          </ThemeProvider>
        </PersistQueryClientProvider>
      </ErrorBoundary>
    </HelmetProvider>
  )
}

export default AppProvider
