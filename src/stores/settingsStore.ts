import { create } from 'zustand';
import type { SupportedLanguage, UserSettings } from '@/types/radio';
import { storageService } from '@/services/cache/indexedDb';
import { audioEngine } from '@/services/audio/audioEngine';

const DEFAULT_SETTINGS: UserSettings = {
  language: 'en',
  defaultVolume: 0.8,
  autoRotateGlobe: true,
  globeQuality: 'auto',
  reducedMotion: false,
  maxHistoryItems: 50,
  enableRadioGarden: true,
};

interface SettingsStore {
  settings: UserSettings;
  loaded: boolean;

  loadSettings: () => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  resetAll: () => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,

  loadSettings: async () => {
    const saved = await storageService.getSettings();
    const merged = saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS;
    set({ settings: merged, loaded: true });
  },

  updateSettings: async (partial) => {
    const next = { ...get().settings, ...partial };
    set({ settings: next });
    await storageService.saveSettings(next);

    if (partial.defaultVolume !== undefined) {
      audioEngine.setVolume(partial.defaultVolume);
    }
  },

  setLanguage: async (language) => {
    await get().updateSettings({ language });
  },

  resetAll: async () => {
    await storageService.resetAllData();
    set({ settings: DEFAULT_SETTINGS });
    audioEngine.setVolume(DEFAULT_SETTINGS.defaultVolume);
  },
}));
