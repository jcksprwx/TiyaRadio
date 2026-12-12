import { create } from 'zustand';
import type { RadioStation } from '@/types/radio';
import { storageService } from '@/services/cache/indexedDb';

interface FavoritesStore {
  favorites: RadioStation[];
  favoriteIds: Set<string>;
  loaded: boolean;

  loadFavorites: () => Promise<void>;
  toggleFavorite: (station: RadioStation) => Promise<boolean>;
  isFavorite: (stationId: string) => boolean;
  exportFavoritesJson: () => string;
  importFavoritesJson: (rawJson: string) => Promise<number>;
  clearFavorites: () => Promise<void>;
}

export const useFavoritesStore = create<FavoritesStore>((set, get) => ({
  favorites: [],
  favoriteIds: new Set<string>(),
  loaded: false,

  loadFavorites: async () => {
    const items = await storageService.getFavorites();
    set({
      favorites: items,
      favoriteIds: new Set(items.map((s) => s.id)),
      loaded: true,
    });
  },

  toggleFavorite: async (station) => {
    const exists = get().favoriteIds.has(station.id);
    if (exists) {
      await storageService.removeFavorite(station.id);
      const next = get().favorites.filter((s) => s.id !== station.id);
      set({
        favorites: next,
        favoriteIds: new Set(next.map((s) => s.id)),
      });
      return false;
    } else {
      await storageService.addFavorite(station);
      const next = [station, ...get().favorites.filter((s) => s.id !== station.id)];
      set({
        favorites: next,
        favoriteIds: new Set(next.map((s) => s.id)),
      });
      return true;
    }
  },

  isFavorite: (stationId) => get().favoriteIds.has(stationId),

  exportFavoritesJson: () => {
    return JSON.stringify(
      {
        app: 'Tiya Radio',
        version: 1,
        exportedAt: new Date().toISOString(),
        favorites: get().favorites,
      },
      null,
      2,
    );
  },

  importFavoritesJson: async (rawJson) => {
    const parsed = JSON.parse(rawJson) as { favorites?: unknown } | unknown[];
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as { favorites?: unknown[] })?.favorites)
        ? (parsed as { favorites: unknown[] }).favorites
        : [];

    const validStations: RadioStation[] = [];
    for (const item of list) {
      if (
        item &&
        typeof item === 'object' &&
        'id' in item &&
        'name' in item &&
        'country' in item &&
        typeof (item as RadioStation).id === 'string' &&
        typeof (item as RadioStation).name === 'string'
      ) {
        validStations.push(item as RadioStation);
      }
    }

    const mergedMap = new Map<string, RadioStation>();
    for (const s of get().favorites) mergedMap.set(s.id, s);
    for (const s of validStations) mergedMap.set(s.id, s);
    const merged = Array.from(mergedMap.values());

    await storageService.replaceAllFavorites(merged);
    set({
      favorites: merged,
      favoriteIds: new Set(merged.map((s) => s.id)),
    });
    return validStations.length;
  },

  clearFavorites: async () => {
    await storageService.replaceAllFavorites([]);
    set({ favorites: [], favoriteIds: new Set() });
  },
}));
