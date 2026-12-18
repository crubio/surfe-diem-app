import { Helmet } from 'react-helmet-async';
import {
  spotPlaceJsonLd,
  buoyPlaceJsonLd,
  breadcrumbJsonLd,
  spotBreadcrumbs,
  buoyBreadcrumbs,
} from 'config/seo-meta';

type SpotArg = Parameters<typeof spotPlaceJsonLd>[0];
type BuoyArg = Parameters<typeof buoyPlaceJsonLd>[0];

/** Same Place + BreadcrumbList objects that prerender.js writes into the static HTML */
export const SurfSpotStructuredData = ({ spot }: { spot: SpotArg }) => (
  <Helmet>
    <script type="application/ld+json">{JSON.stringify(spotPlaceJsonLd(spot))}</script>
    <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd(spotBreadcrumbs(spot)))}</script>
  </Helmet>
);

export const BuoyStructuredData = ({ buoy }: { buoy: BuoyArg }) => (
  <Helmet>
    <script type="application/ld+json">{JSON.stringify(buoyPlaceJsonLd(buoy))}</script>
    <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd(buoyBreadcrumbs(buoy)))}</script>
  </Helmet>
);
