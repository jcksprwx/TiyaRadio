import { create } from 'zustand';
import type { StationSearchParams, StationSortOption } from '@/types/radio';

interface DiscoveryStore {
  filters: StationSearchParams;
  recentRandomIds: string[];

  setQuery: (query: string) => void;
  setFilters: (partial: Partial<StationSearchParams>) => void;
  setSort: (sort: StationSortOption) => void;
  resetFilters: () => void;
  addRandomId: (id: string) => void;
}

const DEFAULT_FILTERS: StationSearchParams = {
  query: '',
  sort: 'votes',
  page: 1,
  limit: 30,
};

export const useDiscoveryStore = create<DiscoveryStore>((set) => ({
  filters: DEFAULT_FILTERS,
  recentRandomIds: [],

  setQuery: (query) =>
    set((state) => ({
      filters: { ...state.filters, query, page: 1 },
    })),

  setFilters: (partial) =>
    set((state) => ({
      filters: { ...state.filters, ...partial, page: partial.page ?? 1 },
    })),

  setSort: (sort) =>
    set((state) => ({
      filters: { ...state.filters, sort, page: 1 },
    })),

  resetFilters: () => set({ filters: DEFAULT_FILTERS }),

  addRandomId: (id) =>
    set((state) => ({
      recentRandomIds: [id, ...state.recentRandomIds].slice(0, 25),
    })),
}));
