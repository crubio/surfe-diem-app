import type { BatchConditionsResult, Buoy, BuoyBatchData, CurrentConditions, Favorite, FavoriteCreate, Spot } from '../types';
import { buoyPlace } from '../config/seo-meta';
import { transformConditionsToConditionResult, type ConditionScore } from './conditions';
import { formatDirection } from './formatting';
import { metersToFeet } from './nws-parser';
import { goToBuoyPage, goToSpotPage } from './routing';
import { getDisplaySwell } from './swell-power';

export type LineupData = {
  buoys?: BuoyBatchData[];
  spots?: BatchConditionsResult[];
  /** Some of the requests failed, so a missing reading may just not have loaded */
  isIncomplete?: boolean;
};

export type LineupSort = 'saved' | 'best';

export interface LineupReading {
  heightFt: number;
  periodS: number | null;
  /** Compass point the swell comes from, e.g. "WNW" */
  direction: string | null;
  directionDeg: number | null;
}

/** One saved spot or buoy with everything its card shows. */
export interface LineupItem {
  key: string;
  favorite: Favorite;
  label: string;
  to: string;
  reading: LineupReading | null;
  /** Spots with a swell reading only: a buoy sits offshore, so a surf rating would mislead */
  score: ConditionScore | null;
  /** Wind for a spot, age of the reading for a buoy */
  detail: string | null;
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

const COMPASS_WORDS: Record<string, string> = { N: 'north', E: 'east', S: 'south', W: 'west' };

/** "WNW" → "west-northwest" */
const compassWords = (point: string): string => {
  const words = [...point].map((letter) => COMPASS_WORDS[letter] ?? letter);
  return words.length === 3 ? `${words[0]}-${words[1]}${words[2]}` : words.join('');
};

/** The reading as a screen reader should say it: "3.9 feet at 20 seconds, from the west-northwest" */
export const spokenReading = ({ heightFt, periodS, direction }: LineupReading, asRange = false): string =>
  `${heightFt.toFixed(1)}${asRange ? ` to ${(heightFt + 1).toFixed(1)}` : ''} feet` +
  (periodS != null ? ` at ${Math.round(periodS)} seconds` : '') +
  (direction ? `, from the ${compassWords(direction)}` : '');

/** Leading number of an API string such as "7.9 ft" or "19.0 sec"; null when there is none. */
const leadingNumber = (value: string | undefined): number | null => {
  const parsed = parseFloat(value ?? '');
  return Number.isFinite(parsed) ? parsed : null;
};

/** "Measured 25 min ago"; null for a missing or unreadable time. */
export const formatReadingAge = (iso: string | undefined, now: number = Date.now()): string | null => {
  const time = Date.parse(iso ?? '');
  if (Number.isNaN(time)) return null;
  const minutes = Math.max(0, Math.round((now - time) / 60000));
  if (minutes < 1) return 'Measured just now';
  if (minutes < 60) return `Measured ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `Measured ${hours} hr ago`;
  return `Measured ${Math.round(hours / 24)} days ago`;
};

const buoyDetails = (data: BuoyBatchData | undefined): Pick<LineupItem, 'reading' | 'score' | 'detail'> => {
  const [meta, swell] = Array.isArray(data?.observation) ? data!.observation : [];
  const heightFt = leadingNumber(swell?.swell_height);
  if (heightFt == null) return { reading: null, score: null, detail: null };

  const compass = COMPASS.indexOf(swell?.direction ?? '');
  return {
    reading: {
      heightFt,
      periodS: leadingNumber(swell?.period),
      direction: swell?.direction || null,
      directionDeg: compass >= 0 ? compass * 22.5 : null,
    },
    score: null,
    detail: formatReadingAge((meta as { observed_at?: string } | undefined)?.observed_at),
  };
};

/** Swell, rating and wind for a spot, as every homepage card shows them */
export const spotDetails = (conditions: CurrentConditions | null | undefined): Pick<LineupItem, 'reading' | 'score' | 'detail'> => {
  const swell = conditions ? getDisplaySwell(conditions) : null;
  if (!conditions || !swell) return { reading: null, score: null, detail: null };

  const result = transformConditionsToConditionResult(conditions, { id: 0, name: '', slug: '' });
  const windFrom = conditions.wind_direction != null ? ` ${formatDirection(conditions.wind_direction)}` : '';
  return {
    reading: {
      heightFt: metersToFeet(swell.heightM),
      periodS: swell.periodS != null && swell.periodS > 0 ? swell.periodS : null,
      direction: swell.direction != null ? formatDirection(swell.direction) : null,
      directionDeg: swell.direction,
    },
    score: result.score,
    detail: result.windSpeedValue != null ? `Wind ${result.windSpeedValue} mph${windFrom}` : null,
  };
};

/** Name to show: buoys lose NOAA's "Station 46042 - … 27NM WNW of" wording */
export const favoriteLabel = ({ type, id, name }: FavoriteCreate): string =>
  (type === 'buoy' && buoyPlace({ location_id: String(id), name })) || name;

export const buildLineup = (favorites: Favorite[], data?: LineupData, spots: Spot[] = []): LineupItem[] => {
  const slugs = new Map(spots.map((spot) => [String(spot.id), spot.slug]));
  return favorites.map((favorite) => {
    const id = String(favorite.id);
    const isSpot = favorite.type === 'spot';
    return {
      key: `${favorite.type}-${id}`,
      favorite,
      label: favoriteLabel(favorite),
      to: isSpot ? goToSpotPage(id, slugs.get(id)) : goToBuoyPage(id),
      ...(isSpot
        ? spotDetails(data?.spots?.find((s) => String(s.spot_id) === id)?.conditions)
        : buoyDetails(data?.buoys?.find((b) => String(b.id) === id))),
    };
  });
};

/** Best first: rated spots by score, then everything unrated. Ties keep their saved order. */
export const sortLineup = (items: LineupItem[], sort: LineupSort): LineupItem[] =>
  sort === 'saved' ? items : [...items].sort((a, b) => (b.score?.value ?? -1) - (a.score?.value ?? -1));

/**
 * The top-scoring spot, and how many others share its score (neighbours often read the same
 * buoy). Null when there is nothing to choose between: under two rated spots, or all tied.
 */
export const bestOfLineup = (items: LineupItem[]): { item: LineupItem; tied: number } | null => {
  const rated = sortLineup(items.filter((item) => item.score), 'best');
  if (rated.length < 2) return null;
  const tied = rated.filter((item) => item.score!.value === rated[0].score!.value).length - 1;
  return tied === rated.length - 1 ? null : { item: rated[0], tied };
};

/** Same stored shape as the Save buttons on the spot and buoy pages. */
export const spotToFavorite = (spot: Spot): FavoriteCreate => ({
  id: String(spot.id),
  type: 'spot',
  name: spot.name,
  subregion_name: spot.subregion_name,
  latitude: spot.latitude,
  longitude: spot.longitude,
});

export const buoyToFavorite = (buoy: Buoy): FavoriteCreate => ({
  id: String(buoy.location_id),
  type: 'buoy',
  name: buoy.name,
  location: buoy.location,
});

const SORT_KEY = 'surfe-diem-lineup-sort';

export const loadLineupSort = (): LineupSort => {
  try {
    return localStorage.getItem(SORT_KEY) === 'best' ? 'best' : 'saved';
  } catch {
    return 'saved';
  }
};

export const saveLineupSort = (sort: LineupSort): void => {
  try {
    localStorage.setItem(SORT_KEY, sort);
  } catch {
    // Storage blocked: the choice lasts until the page closes
  }
};
