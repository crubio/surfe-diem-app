export interface PageMeta {
  /** Path without a leading slash; '' for the home page */
  path: string;
  title: string;
  description: string;
}

/** NWS forecast coverage from the API: 'full', 'partial' or null (none) */
export type ForecastCoverage = 'full' | 'partial' | null | undefined;

interface SpotLike {
  id: number;
  name: string;
  slug?: string | null;
  subregion_name?: string | null;
  forecast?: ForecastCoverage;
}

interface SpotFull extends SpotLike {
  latitude: number;
  longitude: number;
  timezone?: string | null;
}

interface BuoyLike {
  name?: string | null;
  location_id: string;
}

interface BuoyFull extends BuoyLike {
  description?: string | null;
  location?: string | null;
  url?: string | null;
  latitude?: number;
  longitude?: number;
}

export interface BreadcrumbItem {
  name: string;
  /** Path without a leading slash; '' for the home page */
  path: string;
}

/** A schema.org JSON-LD object */
export type JsonLd = Record<string, unknown>;

export declare const SITE_URL: string;
export declare const SITE_NAME: string;
export declare const DEFAULT_OG_IMAGE: string;
export declare const NEARBY_RADIUS_MI: number;
export declare const NEARBY_SPOTS_LIMIT: number;
export declare const NEARBY_BUOYS_LIMIT: number;
export declare const NEARBY_TEXT: Record<'spotTitle' | 'buoyTitle' | 'subtitle' | 'buoys' | 'spots', string>;
export declare const STATIC_PAGES: Record<'home' | 'about' | 'map' | 'buoys' | 'spots', PageMeta>;

export declare const cleanName: (name: string | null | undefined) => string;
export declare const spotPath: (spot: { slug?: string | null; id: number }) => string;
export declare const buoyPath: (buoy: { location_id: string }) => string;
export declare const canonicalUrl: (path: string) => string;
export declare const coverageText: (forecast: ForecastCoverage) => string;
export declare const spotMeta: (spot: SpotLike) => PageMeta;
export declare const buoyPlace: (buoy: BuoyLike) => string;
export declare const buoyLabel: (buoy: BuoyLike) => string;
export declare const buoyMeta: (buoy: BuoyLike) => PageMeta;
export declare const milesBetween: (lat1: number, lng1: number, lat2: number, lng2: number) => number;
export declare const formatMiles: (miles: number) => string;
export declare function nearestTo<T extends { latitude: number; longitude: number }>(
  items: T[],
  lat: number,
  lng: number,
  options?: { limit?: number; keyOf?: (item: T) => unknown; excludeKey?: unknown }
): (T & { distance: number })[];

export declare const FEATURED_SPOT_SLUGS: string[];
export declare const TITLE_MAX: number;
export declare const isIndexableBuoy: (
  buoy: { latitude?: number; longitude?: number },
  spots: { latitude: number; longitude: number }[]
) => boolean;
export declare const breadcrumbJsonLd: (items: BreadcrumbItem[]) => JsonLd;
export declare const spotBreadcrumbs: (spot: SpotLike) => BreadcrumbItem[];
export declare const buoyBreadcrumbs: (buoy: BuoyLike) => BreadcrumbItem[];
export declare const spotPlaceJsonLd: (spot: SpotFull) => JsonLd;
export declare const buoyPlaceJsonLd: (buoy: BuoyFull) => JsonLd;
export declare const homeJsonLd: () => JsonLd[];

/** One month of /locations/climatology for a buoy */
export interface ClimatologyMonth {
  month: number;
  wvht_mean_m?: number | null;
  wvht_p90_m?: number | null;
  dpd_mean_s?: number | null;
  wtmp_mean_c?: number | null;
  mwd_mode?: string | null;
  n?: number;
}
export interface BuoyClimatology {
  years_with_data?: number[];
  months: ClimatologyMonth[];
}
/** The API's /locations/climatology `buoys` map, keyed by station id */
export type ClimatologyMap = Record<string, BuoyClimatology>;

export interface SeasonSummary {
  bigMonths: string[];
  bigHeightM: number;
  bigPeriodS: number | null;
  bigDirection: string | null;
  calmMonths: string[];
  calmHeightM: number;
  waterMinC: number | null;
  waterMaxC: number | null;
}
export interface MonthlyRow {
  month: string;
  height: string | null;
  bigDays: string | null;
  period: string | null;
  direction: string | null;
  water: string | null;
}

export declare const MONTHS: string[];
export declare const SEASON_MIN_MONTHS: number;
export declare const formatHeight: (m: number) => string;
export declare const formatHeightRange: (minM: number, maxM: number) => string;
export declare const formatTemp: (c: number) => string;
export declare function climatologyBuoy<T extends { location_id: string; latitude: number; longitude: number }>(
  buoys: T[],
  lat: number,
  lng: number,
  climatology: ClimatologyMap | null | undefined
): (T & { distance: number; months: ClimatologyMonth[]; years: number }) | null;
export declare const seasonSummary: (months: ClimatologyMonth[] | null | undefined) => SeasonSummary | null;
export declare const seasonSentences: (
  summary: SeasonSummary | null,
  source: { label: string; distance?: number | null; years: number; sameAsNearest?: boolean }
) => string[];
export declare const spotIntroSentences: (
  spot: { name: string; subregion_name?: string | null },
  nearestBuoy: (BuoyLike & { distance: number }) | null | undefined
) => string[];
export declare const monthlyRows: (months: ClimatologyMonth[] | null | undefined) => MonthlyRow[];
export declare const MONTHLY_COLUMNS: [keyof MonthlyRow, string][];
export declare const SEASON_TEXT: { spotTitle: string; buoyTitle: string; buoyNote: (years: number) => string };

export interface Region<S = SpotFull> {
  name: string;
  slug: string;
  spots: S[];
  latitude: number;
  longitude: number;
}
export declare const REGION_MIN_SPOTS: number;
export declare const NEARBY_REGION_RADIUS_MI: number;
export declare const NEARBY_REGIONS_LIMIT: number;
export declare const DESCRIPTION_MAX: number;
export declare const regionSlug: (name: string | null | undefined) => string;
export declare const regionPath: (region: { slug: string }) => string;
export declare function groupRegions<S extends { subregion_name?: string | null; latitude: number; longitude: number }>(
  spots: S[]
): Region<S>[];
export declare const isIndexableRegion: (region: { spots: unknown[] }) => boolean;
export declare const regionMeta: (region: Region<{ name: string }>) => PageMeta;
export declare const regionIntroSentences: (region: Region<{ forecast?: ForecastCoverage }>) => string[];
/** location_id -> region slug, for buoys with a spot within NEARBY_RADIUS_MI */
export declare const buoyRegions: (
  buoys: { location_id: string; latitude: number; longitude: number }[],
  spots: { subregion_name?: string | null; latitude: number; longitude: number }[]
) => Map<string, string>;
export declare function regionBuoys<T extends { location_id: string; latitude: number; longitude: number }>(
  region: Region<unknown>,
  buoys: T[],
  assignments: Map<string, string>
): (T & { distance: number })[];
export declare function nearbyRegions<R extends Region<unknown>>(region: Region<unknown>, regions: R[]): (R & { distance: number })[];
export declare const regionBreadcrumbs: (region: { name: string; slug: string }) => BreadcrumbItem[];
export declare const REGION_TEXT: { spots: string; buoys: string; nearby: string };
export declare const BUOYS_TEXT: { heading: string; intro: (n: number) => string };
