export interface Pick<T> {
  spot: T;
  /** "Best right now and cleanest" */
  title: string;
}

/**
 * One entry per spot: a spot that wins several categories gets one card naming them all,
 * in the order the categories are given. Categories without a winner are left out.
 */
export const groupPicks = <T extends { spotId: number }>(categories: { title: string; spot: T | null | undefined }[]): Pick<T>[] => {
  const bySpot = new Map<number, { spot: T; titles: string[] }>();
  categories.forEach(({ title, spot }) => {
    if (!spot) return;
    const entry = bySpot.get(spot.spotId);
    if (entry) entry.titles.push(title.toLowerCase());
    else bySpot.set(spot.spotId, { spot, titles: [title] });
  });
  return [...bySpot.values()].map(({ spot, titles }) => ({
    spot,
    title: titles.length > 1 ? `${titles.slice(0, -1).join(', ')} and ${titles[titles.length - 1]}` : titles[0],
  }));
};
