import { create } from 'zustand';
import type {
  ColorMode,
  ColorTheme,
  SupportedLanguage,
  UserSettings,
} from '@/types/radio';
import { storageService } from '@/services/cache/indexedDb';
import { audioEngine } from '@/services/audio/audioEngine';

const THEME_KEY = 'tiya_radio_theme';
const MODE_KEY = 'tiya_radio_mode';

function readInitialMode(): ColorMode {
  try {
    const v = localStorage.getItem(MODE_KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch {
    // Ignore
  }
  return 'dark';
}

function readInitialTheme(): ColorTheme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (
      v === 'midnight-cyan' ||
      v === 'aurora-emerald' ||
      v === 'sunset-amber' ||
      v === 'royal-indigo'
    ) {
      return v;
    }
  } catch {
    // Ignore
  }
  return 'midnight-cyan';
}

export function applyThemeToDocument(mode: ColorMode, theme: ColorTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.mode = mode;
  root.dataset.theme = theme;
  root.classList.toggle('dark', mode === 'dark');
  root.classList.toggle('light', mode === 'light');
  root.style.colorScheme = mode;
  try {
    localStorage.setItem(MODE_KEY, mode);
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

const DEFAULT_SETTINGS: UserSettings = {
  language: 'en',
  colorMode: readInitialMode(),
  colorTheme: readInitialTheme(),
  defaultVolume: 0.8,
  autoRotateGlobe: true,
  globeQuality: 'auto',
  reducedMotion: false,
  maxHistoryItems: 50,
  enableRadioGarden: true,
};

applyThemeToDocument(DEFAULT_SETTINGS.colorMode, DEFAULT_SETTINGS.colorTheme);

interface SettingsStore {
  settings: UserSettings;
  loaded: boolean;

  loadSettings: () => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  setColorMode: (mode: ColorMode) => Promise<void>;
  toggleColorMode: () => Promise<void>;
  setColorTheme: (theme: ColorTheme) => Promise<void>;
  resetAll: () => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,

  loadSettings: async () => {
    const saved = await storageService.getSettings();
    const merged = saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS;
    applyThemeToDocument(merged.colorMode, merged.colorTheme);
    set({ settings: merged, loaded: true });
  },

  updateSettings: async (partial) => {
    const next = { ...get().settings, ...partial };
    applyThemeToDocument(next.colorMode, next.colorTheme);
    set({ settings: next });
    await storageService.saveSettings(next);

    if (partial.defaultVolume !== undefined) {
      audioEngine.setVolume(partial.defaultVolume);
    }
  },

  setLanguage: async (language) => {
    await get().updateSettings({ language });
  },

  setColorMode: async (colorMode) => {
    await get().updateSettings({ colorMode });
  },

  toggleColorMode: async () => {
    const next: ColorMode =
      get().settings.colorMode === 'dark' ? 'light' : 'dark';
    await get().updateSettings({ colorMode: next });
  },

  setColorTheme: async (colorTheme) => {
    await get().updateSettings({ colorTheme });
  },

  resetAll: async () => {
    await storageService.resetAllData();
    applyThemeToDocument('dark', 'midnight-cyan');
    set({
      settings: {
        ...DEFAULT_SETTINGS,
        colorMode: 'dark',
        colorTheme: 'midnight-cyan',
      },
    });
    audioEngine.setVolume(DEFAULT_SETTINGS.defaultVolume);
  },
}));
