/** A spot or buoy as the search fields show it */
export interface PlaceOption {
  /** Spot id or buoy location_id */
  id: string;
  name: string;
  /** Second line: a spot's region, a buoy's station number */
  detail: string;
}

/** Most matches rendered at once; there are about 2,000 spots */
export const MAX_RESULTS = 50;

/** Lower case, no accents or apostrophes, punctuation as spaces: "Maverick's" → "mavericks" */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’ʻ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * Places whose name or detail contains every word typed, best first: name starts with the query,
 * then the detail (region or station) does, then every word is in the name, then the rest.
 * Ties go by name.
 */
export const searchPlaces = (options: PlaceOption[], query: string): PlaceOption[] => {
  const q = normalize(query);
  if (!q) return options;
  const words = q.split(' ');

  return options
    .flatMap((option) => {
      const name = normalize(option.name);
      const detail = normalize(option.detail);
      if (!words.every((word) => `${name} ${detail}`.includes(word))) return [];
      const rank = name.startsWith(q) ? 0 : detail.startsWith(q) ? 1 : words.every((word) => name.includes(word)) ? 2 : 3;
      return [{ option, rank }];
    })
    .sort((a, b) => a.rank - b.rank || a.option.name.localeCompare(b.option.name))
    .map(({ option }) => option);
};
