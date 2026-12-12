import {
  Compass,
  Flag,
  Heart,
  History,
  Home,
  Info,
  Music2,
  Search,
  Settings,
  WifiOff,
} from 'lucide-react';
import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { radioService } from '@/services/radio/radioService';
import { useDiscoveryStore } from '@/stores/discoveryStore';
import { useGlobeStore } from '@/stores/globeStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useSettingsStore } from '@/stores/settingsStore';
import type { SupportedLanguage } from '@/types/radio';
import { cn } from '@/utils/cn';
import { PersistentPlayer } from '@/components/player/PersistentPlayer';
import {
  AnimatedModeToggle,
  ThemePalettePicker,
} from '@/components/ui/ThemeSwitcher';

export function AppShell({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  useKeyboardShortcuts();

  const currentStation = usePlayerStore((s) => s.currentStation);
  const playStation = usePlayerStore((s) => s.playStation);
  const selectStation = useGlobeStore((s) => s.selectStation);
  const recentRandomIds = useDiscoveryStore((s) => s.recentRandomIds);
  const addRandomId = useDiscoveryStore((s) => s.addRandomId);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const handleLanguageChange = async (lang: SupportedLanguage) => {
    await i18n.changeLanguage(lang);
    await setLanguage(lang);
  };

  const handleSurpriseMe = async () => {
    const station = await radioService.getRandomStation(new Set(recentRandomIds));
    if (!station) return;
    addRandomId(station.id);
    selectStation(station);
    void playStation(station);
    if (window.location.pathname !== '/') {
      navigate('/');
    }
  };

  const navItems = [
    { to: '/', label: t('nav.home', 'Home'), icon: Home, end: true },
    { to: '/explore', label: t('nav.explore'), icon: Search },
    { to: '/countries', label: t('nav.countries'), icon: Flag },
    { to: '/genres', label: t('nav.genres'), icon: Music2 },
    { to: '/favorites', label: t('nav.favorites'), icon: Heart },
    { to: '/recently-played', label: t('nav.recentlyPlayed'), icon: History },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
    { to: '/about', label: t('nav.about', 'About'), icon: Info },
  ];

  return (
    <div className="tiya-app-bg flex min-h-screen flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="tiya-sidebar-bg hidden w-64 shrink-0 flex-col justify-between border-e p-4 md:flex">
        <div>
          <Link to="/" className="flex items-center gap-3 px-1.5 py-1.5">
            <img
              src="/logo.png"
              alt="Tiya Radio"
              className="h-12 w-12 shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(34,211,238,0.25)]"
            />
            <div>
              <span className="font-display block text-lg font-bold tracking-tight text-white">
                {t('brand.name')}
              </span>
              <span className="block text-[11px] text-cyan-400/90">
                {t('brand.tagline')}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => void handleSurpriseMe()}
            className="tiya-accent-gradient mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-95"
          >
            <Compass className="h-4 w-4" />
            {t('actions.surpriseMe')}
          </button>

          <nav className="mt-6 space-y-1" aria-label="Main Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                      isActive
                        ? 'bg-cyan-500/12 text-cyan-300 ring-1 ring-cyan-500/25'
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-100',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-4 border-t border-slate-800/80 pt-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <ThemePalettePicker />
            <AnimatedModeToggle compact />
          </div>

          <div>
            <label
              htmlFor="desktop-lang-select"
              className="mb-1.5 block px-1 text-[11px] font-medium text-slate-400"
            >
              {t('pages.settings.language')}
            </label>
            <select
              id="desktop-lang-select"
              value={i18n.language?.slice(0, 2) || 'en'}
              onChange={(e) =>
                void handleLanguageChange(e.target.value as SupportedLanguage)
              }
              className="w-full rounded-xl border border-slate-800 bg-[#0b1326] px-3 py-2 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel} ({lang.label})
                </option>
              ))}
            </select>
          </div>

          <Link
            to="/about"
            className="block px-1 text-[11px] text-slate-400 transition hover:text-cyan-300"
          >
            Designed by <span className="font-semibold text-slate-200">Rituraj</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="flex items-center justify-between border-b border-slate-800/80 bg-[#080f21]/95 px-4 py-2.5 backdrop-blur-md md:hidden">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="Tiya Radio"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <span className="font-display text-base font-bold text-white">
            {t('brand.name')}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <AnimatedModeToggle compact />

          <button
            type="button"
            onClick={() => void handleSurpriseMe()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-2.5 py-1.5 text-xs font-medium text-cyan-300 ring-1 ring-cyan-500/30"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>{t('actions.surpriseMe')}</span>
          </button>

          <select
            aria-label={t('pages.settings.language')}
            value={i18n.language?.slice(0, 2) || 'en'}
            onChange={(e) =>
              void handleLanguageChange(e.target.value as SupportedLanguage)
            }
            className="rounded-lg border border-slate-800 bg-[#0b1326] px-2 py-1.5 text-xs text-slate-200"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.code.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          'flex-1 overflow-x-hidden',
          currentStation ? 'pb-36 md:pb-24' : 'pb-20 md:pb-6',
        )}
      >
        {!isOnline && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{t('offline.banner')}</span>
          </div>
        )}
        {children}
      </main>

      {/* Persistent Bottom Audio Player */}
      <PersistentPlayer />

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-40 flex items-center justify-around border-t border-slate-800/90 bg-[#080f21]/95 py-1.5 backdrop-blur-xl md:hidden"
        aria-label="Mobile Navigation"
      >
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium transition',
                  isActive ? 'text-cyan-300' : 'text-slate-400',
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
