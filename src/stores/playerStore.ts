import { create } from 'zustand';
import type {
  HistoryEntry,
  PlaybackErrorCategory,
  PlaybackStatus,
  RadioStation,
} from '@/types/radio';
import { audioEngine } from '@/services/audio/audioEngine';
import { storageService } from '@/services/cache/indexedDb';
import { radioService } from '@/services/radio/radioService';
import { useSettingsStore } from './settingsStore';

interface PlayerStore {
  currentStation: RadioStation | null;
  status: PlaybackStatus;
  volume: number;
  muted: boolean;
  errorCategory: PlaybackErrorCategory | null;
  errorMessage: string | null;
  isExpanded: boolean;
  history: HistoryEntry[];

  init: () => Promise<void>;
  playStation: (station: RadioStation) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  pause: () => void;
  resume: () => Promise<void>;
  stop: () => void;
  retry: () => Promise<void>;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setExpanded: (expanded: boolean) => void;
  removeHistoryEntry: (stationId: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

let initialized = false;

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  currentStation: null,
  status: 'idle',
  volume: audioEngine.getState().volume,
  muted: audioEngine.getState().muted,
  errorCategory: null,
  errorMessage: null,
  isExpanded: false,
  history: [],

  init: async () => {
    if (!initialized) {
      initialized = true;
      audioEngine.subscribe((engineState) => {
        set({
          currentStation: engineState.station,
          status: engineState.status,
          volume: engineState.volume,
          muted: engineState.muted,
          errorCategory: engineState.errorCategory,
          errorMessage: engineState.errorMessage,
        });

        // Persist local health feedback when stream succeeds or fails
        if (engineState.station && engineState.status === 'playing') {
          void storageService.saveHealthRecord({
            stationId: engineState.station.id,
            status: 'online',
            providerOk: engineState.station.lastCheckOk,
            lastCheckedAt: new Date().toISOString(),
          });
        } else if (engineState.station && engineState.status === 'error') {
          void storageService.saveHealthRecord({
            stationId: engineState.station.id,
            status:
              engineState.errorCategory === 'unsupported-format'
                ? 'unsupported-format'
                : 'connection-error',
            providerOk: engineState.station.lastCheckOk,
            lastCheckedAt: new Date().toISOString(),
            errorCategory: engineState.errorCategory ?? 'unknown',
            note: engineState.errorMessage ?? undefined,
          });
        }
      });
    }

    const history = await storageService.getHistory(
      useSettingsStore.getState().settings.maxHistoryItems,
    );
    set({ history });
  },

  playStation: async (station) => {
    let target = station;
    if (!target.streamUrl && target.provider === 'online-radio-fm') {
      const resolved = await radioService.getStationById(target.id);
      if (resolved) target = resolved;
    }
    const maxItems = useSettingsStore.getState().settings.maxHistoryItems;
    void radioService.reportClick(target);
    const updatedHistory = await storageService.recordHistory(target, maxItems);
    set({ history: updatedHistory });
    await audioEngine.play(target);
  },

  togglePlayPause: async () => {
    await audioEngine.togglePlayPause();
  },

  pause: () => {
    audioEngine.pause();
  },

  resume: async () => {
    await audioEngine.resume();
  },

  stop: () => {
    audioEngine.stop();
    set({ isExpanded: false });
  },

  retry: async () => {
    const current = get().currentStation;
    if (current) {
      await audioEngine.play(current);
    }
  },

  setVolume: (volume) => {
    audioEngine.setVolume(volume);
  },

  toggleMute: () => {
    audioEngine.toggleMute();
  },

  setExpanded: (expanded) => {
    set({ isExpanded: expanded });
  },

  removeHistoryEntry: async (stationId) => {
    await storageService.removeHistoryEntry(stationId);
    set((state) => ({
      history: state.history.filter((h) => h.stationId !== stationId),
    }));
  },

  clearHistory: async () => {
    await storageService.clearHistory();
    set({ history: [] });
  },
}));
