import { ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AnimatedModeToggle,
  COLOR_THEMES,
} from '@/components/ui/ThemeSwitcher';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { useFavoritesStore } from '@/stores/favoritesStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useSettingsStore } from '@/stores/settingsStore';
import type { SupportedLanguage } from '@/types/radio';

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const resetAll = useSettingsStore((s) => s.resetAll);
  const clearHistory = usePlayerStore((s) => s.clearHistory);
  const loadFavorites = useFavoritesStore((s) => s.loadFavorites);
  const [notice, setNotice] = useState<string | null>(null);

  const handleLanguageChange = async (lang: SupportedLanguage) => {
    await i18n.changeLanguage(lang);
    await updateSettings({ language: lang });
  };

  const handleClearHistory = async () => {
    await clearHistory();
    setNotice('Listening history cleared.');
  };

  const handleResetApp = async () => {
    await resetAll();
    await clearHistory();
    await loadFavorites();
    await i18n.changeLanguage('en');
    setNotice('All local Tiya Radio data has been reset.');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          {t('pages.settings.title')}
        </h1>
      </div>

      {notice && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200">
          {notice}
        </div>
      )}

      <div className="glass-panel space-y-6 rounded-2xl p-6">
        {/* Dark / Light Mode */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="block text-sm font-medium text-slate-200">
              Appearance Mode
            </span>
            <span className="text-xs text-slate-400">
              Switch between Dark and Light mode
            </span>
          </div>
          <AnimatedModeToggle />
        </div>

        {/* Color Theme */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <span className="text-sm font-medium text-slate-200">
            Color Theme
          </span>
          <div className="flex flex-wrap gap-2">
            {COLOR_THEMES.map((theme) => {
              const active = settings.colorTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => void updateSettings({ colorTheme: theme.id })}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 text-white'
                      : 'border-slate-800 bg-[#0b1326] text-slate-300'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: theme.swatch }}
                  />
                  {theme.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Language */}
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <label
            htmlFor="settings-lang"
            className="text-sm font-medium text-slate-200"
          >
            {t('pages.settings.language')}
          </label>
          <select
            id="settings-lang"
            value={i18n.language?.slice(0, 2) || 'en'}
            onChange={(e) =>
              void handleLanguageChange(e.target.value as SupportedLanguage)
            }
            className="rounded-xl border border-slate-800 bg-[#060b19] px-3 py-2 text-sm text-white"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeLabel} ({l.label})
              </option>
            ))}
          </select>
        </div>

        {/* Default Volume */}
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <label
            htmlFor="settings-volume"
            className="text-sm font-medium text-slate-200"
          >
            {t('pages.settings.defaultVolume')} (
            {Math.round(settings.defaultVolume * 100)}%)
          </label>
          <input
            id="settings-volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.defaultVolume}
            onChange={(e) =>
              void updateSettings({
                defaultVolume: Number.parseFloat(e.target.value),
              })
            }
            className="w-48 cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Reduced Motion */}
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span className="text-sm font-medium text-slate-200">
            {t('pages.settings.reducedMotion')}
          </span>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) =>
              void updateSettings({ reducedMotion: e.target.checked })
            }
            className="h-4 w-4 accent-cyan-400"
          />
        </label>
      </div>

      {/* Data & Privacy */}
      <div className="glass-panel space-y-4 rounded-2xl p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldCheck className="h-4 w-4 text-cyan-400" />
          <span>{t('pages.settings.dataManagement')}</span>
        </div>
        <p className="text-xs text-slate-400">
          {t('pages.settings.privacyNote')}
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => void handleClearHistory()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0b1326] px-4 py-2 text-xs font-medium text-slate-200 hover:border-rose-500/40"
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-400" />
            {t('actions.clearHistory')}
          </button>

          <button
            type="button"
            onClick={() => void handleResetApp()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('actions.resetApp')}
          </button>
        </div>
      </div>
    </div>
  );
}
