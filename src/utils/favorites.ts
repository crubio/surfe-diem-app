import { Favorite, FavoriteableId, FavoriteCreate, FavoriteType } from '../types';

const FAVORITES_STORAGE_KEY = 'surfe-diem-favorites';

/** Ids are compared as strings: older saves may hold numeric spot ids */
const isSame = (fav: Favorite, id: FavoriteableId, type: FavoriteType): boolean =>
  String(fav.id) === String(id) && fav.type === type;

/**
 * Load favorites from localStorage
 */
export const loadFavoritesFromStorage = (): Favorite[] => {
  try {
    const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!stored) return [];
    
    const favorites = JSON.parse(stored);
    
    // Validate that the stored data is an array
    if (!Array.isArray(favorites)) {
      console.warn('Invalid favorites data in localStorage, clearing...');
      localStorage.removeItem(FAVORITES_STORAGE_KEY);
      return [];
    }
    
    return favorites;
  } catch (error) {
    console.error('Error loading favorites from localStorage:', error);
    // Clear corrupted data
    localStorage.removeItem(FAVORITES_STORAGE_KEY);
    return [];
  }
};

/**
 * Save favorites to localStorage
 */
export const saveFavoritesToStorage = (favorites: Favorite[]): void => {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  } catch (error) {
    console.error('Error saving favorites to localStorage:', error);
    // Handle quota exceeded or other storage errors
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      console.warn('localStorage quota exceeded, favorites not saved');
    }
  }
};

/**
 * Add a favorite to the list
 */
export const addFavorite = (favorites: Favorite[], newFavorite: FavoriteCreate): Favorite[] => {
  const favoriteWithTimestamp: Favorite = {
    ...newFavorite,
    addedAt: new Date().toISOString(),
  };
  
  // Check if already exists
  const exists = favorites.some(fav => isSame(fav, newFavorite.id, newFavorite.type));
  if (exists) {
    return favorites; // Already exists, return unchanged
  }
  
  return [...favorites, favoriteWithTimestamp];
};

/**
 * Remove a favorite from the list
 */
export const removeFavorite = (favorites: Favorite[], id: FavoriteableId, type: FavoriteType): Favorite[] => {
  return favorites.filter(fav => !isSame(fav, id, type));
};

/**
 * Put a removed favorite back where it was (the list is kept in the order items were added)
 */
export const restoreFavorite = (favorites: Favorite[], favorite: Favorite): Favorite[] => {
  if (isFavorited(favorites, favorite.id, favorite.type)) return favorites;
  const index = favorites.findIndex((fav) => fav.addedAt > favorite.addedAt);
  return index === -1
    ? [...favorites, favorite]
    : [...favorites.slice(0, index), favorite, ...favorites.slice(index)];
};

/**
 * Check if an item is favorited
 */
export const isFavorited = (favorites: Favorite[], id: FavoriteableId, type: FavoriteType): boolean => {
  return favorites.some(fav => isSame(fav, id, type));
};

/**
 * Get favorites filtered by type
 */
export const getFavoritesByType = (favorites: Favorite[], type: FavoriteType): Favorite[] => {
  return favorites.filter(fav => fav.type === type);
};

