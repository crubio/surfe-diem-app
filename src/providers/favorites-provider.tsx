import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { Favorite, FavoritesState, FavoritesContextType, FavoriteCreate, FavoriteableId, FavoriteType } from '../types';
import {
  loadFavoritesFromStorage,
  saveFavoritesToStorage,
  addFavorite as addFavoriteUtil,
  removeFavorite as removeFavoriteUtil,
  restoreFavorite as restoreFavoriteUtil,
  isFavorited as isFavoritedUtil,
  getFavoritesByType as getFavoritesByTypeUtil,
} from '../utils/favorites';

// Read storage before the first render, so the empty state never flashes for someone with favorites
const getInitialState = (): FavoritesState => {
  try {
    return { favorites: loadFavoritesFromStorage(), isLoading: false, error: null };
  } catch (error) {
    // Storage blocked: start empty rather than fail the whole app
    return { favorites: [], isLoading: false, error: error instanceof Error ? error.message : 'Failed to load favorites' };
  }
};

// Action types
type FavoritesAction =
  | { type: 'ADD_FAVORITE'; payload: FavoriteCreate }
  | { type: 'RESTORE_FAVORITE'; payload: Favorite }
  | { type: 'REMOVE_FAVORITE'; payload: { id: FavoriteableId; type: FavoriteType }; };

// Reducer
const favoritesReducer = (state: FavoritesState, action: FavoritesAction): FavoritesState => {
  switch (action.type) {
    case 'ADD_FAVORITE': {
      const newFavorites = addFavoriteUtil(state.favorites, action.payload);
      return { ...state, favorites: newFavorites };
    }
    case 'REMOVE_FAVORITE': {
      const newFavorites = removeFavoriteUtil(state.favorites, String(action.payload.id), action.payload.type);
      return { ...state, favorites: newFavorites };
    }
    case 'RESTORE_FAVORITE':
      return { ...state, favorites: restoreFavoriteUtil(state.favorites, action.payload) };
    default:
      return state;
  }
};

// Create context
const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

// Provider component
interface FavoritesProviderProps {
  children: ReactNode;
}

export const FavoritesProvider: React.FC<FavoritesProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(favoritesReducer, undefined, getInitialState);

  // Save favorites to localStorage whenever they change
  useEffect(() => {
    saveFavoritesToStorage(state.favorites);
  }, [state.favorites]);

  // Context methods
  const addFavorite = (favorite: FavoriteCreate) => {
    dispatch({ type: 'ADD_FAVORITE', payload: favorite });
  };

  const removeFavorite = (id: FavoriteableId, type: FavoriteType) => {
    dispatch({ type: 'REMOVE_FAVORITE', payload: { id, type } });
  };

  const restoreFavorite = (favorite: Favorite) => {
    dispatch({ type: 'RESTORE_FAVORITE', payload: favorite });
  };

  const isFavorited = (id: FavoriteableId, type: FavoriteType): boolean => {
    return isFavoritedUtil(state.favorites, String(id), type);
  };

  const getFavoritesByType = (type: FavoriteType): Favorite[] => {
    return getFavoritesByTypeUtil(state.favorites, type);
  };

  const contextValue: FavoritesContextType = {
    favorites: state.favorites,
    isLoading: state.isLoading,
    error: state.error,
    addFavorite,
    removeFavorite,
    restoreFavorite,
    isFavorited,
    getFavoritesByType,
  };

  return (
    <FavoritesContext.Provider value={contextValue}>
      {children}
    </FavoritesContext.Provider>
  );
};

// Custom hook to use favorites context
export const useFavorites = (): FavoritesContextType => {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
}; 