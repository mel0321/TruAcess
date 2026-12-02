import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { useAuth } from './AuthContext';

interface FavoritesContextType {
  favorites: number[];
  addFavorite: (placeId: number) => boolean;
  removeFavorite: (placeId: number) => void;
  isFavorite: (placeId: number) => boolean;
}

function readFavorites(userId: number): number[] {
  try {
    const saved = localStorage.getItem(`@TruAcess:favoritos:${userId}`);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      console.error('A lista de favoritos salva não está em um formato válido.');
      return [];
    }

    return [...new Set(parsed.filter((id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0))];
  } catch (error) {
    console.error('Não foi possível carregar os favoritos salvos:', error);
    return [];
  }
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const favoritesKey = userId === null ? null : `@TruAcess:favoritos:${userId}`;
  const [favorites, setFavorites] = useState<number[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null);

  useEffect(() => {
    if (userId === null) {
      setFavorites([]);
      setLoadedUserId(null);
      return;
    }

    setLoadedUserId(null);
    setFavorites(readFavorites(userId));
    setLoadedUserId(userId);
  }, [userId]);

  useEffect(() => {
    if (userId === null || loadedUserId !== userId || !favoritesKey) return;

    try {
      localStorage.setItem(favoritesKey, JSON.stringify(favorites));
    } catch (error) {
      console.error('Não foi possível salvar os favoritos:', error);
    }
  }, [favorites, favoritesKey, loadedUserId, userId]);

  const addFavorite = (placeId: number) => {
    if (userId === null || loadedUserId !== userId) return false;

    setFavorites((current) => {
      if (current.includes(placeId)) return current;
      return [...current, placeId];
    });

    return true;
  };

  const removeFavorite = (placeId: number) => {
    if (userId === null || loadedUserId !== userId) return;
    setFavorites((current) => current.filter((id) => id !== placeId));
  };

  const isFavorite = (placeId: number) => favorites.includes(placeId);

  return (
    <FavoritesContext.Provider value={{ favorites, addFavorite, removeFavorite, isFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites deve ser usado dentro de FavoritesProvider');
  return context;
};