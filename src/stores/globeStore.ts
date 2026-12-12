import { create } from 'zustand';
import type { RadioStation } from '@/types/radio';

interface GlobeTarget {
  latitude: number;
  longitude: number;
  zoom?: number;
  nonce: number;
}

interface GlobeStore {
  selectedStation: RadioStation | null;
  selectedLocationLabel: string | null;
  nearbyStations: RadioStation[];
  target: GlobeTarget | null;
  resetNonce: number;

  selectStation: (station: RadioStation | null) => void;
  focusCoordinates: (lat: number, lon: number, label?: string, zoom?: number) => void;
  setNearbyStations: (stations: RadioStation[], label?: string) => void;
  resetView: () => void;
}

export const useGlobeStore = create<GlobeStore>((set) => ({
  selectedStation: null,
  selectedLocationLabel: null,
  nearbyStations: [],
  target: null,
  resetNonce: 0,

  selectStation: (station) =>
    set((state) => ({
      selectedStation: station,
      target:
        station?.latitude !== undefined && station?.longitude !== undefined
          ? {
              latitude: station.latitude,
              longitude: station.longitude,
              zoom: 2.1,
              nonce: Date.now(),
            }
          : state.target,
    })),

  focusCoordinates: (latitude, longitude, label, zoom = 2.15) =>
    set({
      selectedLocationLabel: label ?? null,
      target: {
        latitude,
        longitude,
        zoom,
        nonce: Date.now(),
      },
    }),

  setNearbyStations: (nearbyStations, label) =>
    set({
      nearbyStations,
      selectedLocationLabel: label ?? null,
    }),

  resetView: () =>
    set((state) => ({
      selectedStation: null,
      selectedLocationLabel: null,
      target: null,
      resetNonce: state.resetNonce + 1,
    })),
}));
