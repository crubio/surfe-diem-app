import { lazy, Suspense, type ReactNode } from "react";
import { StaticPlaceholder } from "components";
import { MaintenanceCard } from "@features/cards/maintenance_card";
import ErrorPage from "pages/error";
import Home from "pages/home";
import { createBrowserRouter, useRouteError } from "react-router-dom";
import { MAINTENANCE_MODE } from "config";
import { AppWrapper } from "./wrapper";

const LocationsPage = lazy(() => import("pages/locations"));
const MapPage = lazy(() => import("pages/map"));
const SpotPage = lazy(() => import("pages/spot"));
const SurfSpotsPage = lazy(() => import("pages/spots"));
const RegionPage = lazy(() => import("pages/region"));
const BuoysPage = lazy(() => import("pages/buoys"));
const AboutPage = lazy(() => import("pages/about"));

const isMaintenanceMode = MAINTENANCE_MODE === 'true' ? true : false;

const Lazy = ({ children }: { children: ReactNode }) => (
  <Suspense fallback={<StaticPlaceholder />}>{children}</Suspense>
);

function RootBoundary() {
  const error = useRouteError();
  return <ErrorPage error={error} />;
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: isMaintenanceMode ? <MaintenanceCard /> : <AppWrapper />,
    errorElement: <RootBoundary />,
        children: [
          {
            path: "/",
            element: <Home />,
          },
          {
            path: "location/:locationId",
            element: <Lazy><LocationsPage /></Lazy>,
          },
          {
            path: "spots",
            element: <Lazy><SurfSpotsPage /></Lazy>,
          },
          {
            path: "spots/:regionSlug",
            element: <Lazy><RegionPage /></Lazy>,
          },
          {
            path: "buoys",
            element: <Lazy><BuoysPage /></Lazy>,
          },
          {
            path: "spot/:spotId",
            element: <Lazy><SpotPage /></Lazy>,
          },
          {
            path: "map",
            element: <Lazy><MapPage /></Lazy>,
          },
          {
            path: "about",
            element: <Lazy><AboutPage /></Lazy>,
          }
        ]
      }    ]);

