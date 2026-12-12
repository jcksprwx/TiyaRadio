import { useQuery } from '@tanstack/react-query';
import {
  Compass,
  Flag,
  History,
  Music2,
  Search,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { StationCard } from '@/components/station/StationCard';
import { AnimatedStationCounter } from '@/components/ui/AnimatedStationCounter';
import { CountryFlag } from '@/components/ui/CountryFlag';
import { radioService } from '@/services/radio/radioService';
import { useDiscoveryStore } from '@/stores/discoveryStore';
import { usePlayerStore } from '@/stores/playerStore';

const QUICK_GENRES = [
  { slug: 'pop', label: 'Pop' },
  { slug: 'bollywood', label: 'Bollywood' },
  { slug: 'news', label: 'News' },
  { slug: 'rock', label: 'Rock' },
  { slug: 'jazz', label: 'Jazz' },
  { slug: 'classical', label: 'Classical' },
  { slug: 'electronic', label: 'Electronic' },
  { slug: 'chill', label: 'Chill & Lo-Fi' },
  { slug: 'talk', label: 'Talk' },
  { slug: 'folk', label: 'Folk' },
];

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');

  const history = usePlayerStore((s) => s.history);
  const playStation = usePlayerStore((s) => s.playStation);
  const recentRandomIds = useDiscoveryStore((s) => s.recentRandomIds);
  const addRandomId = useDiscoveryStore((s) => s.addRandomId);

  const popularQuery = useQuery({
    queryKey: ['popular-stations'],
    queryFn: ({ signal }) => radioService.getPopularStations(12, signal),
    staleTime: 1000 * 60 * 5,
  });

  const countriesQuery = useQuery({
    queryKey: ['countries'],
    queryFn: ({ signal }) => radioService.getCountries(signal),
    staleTime: 1000 * 60 * 60,
  });

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (q) {
      navigate(`/explore?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/explore');
    }
  };

  const handleSurpriseMe = async () => {
    const station = await radioService.getRandomStation(new Set(recentRandomIds));
    if (!station) return;
    addRandomId(station.id);
    void playStation(station);
  };

  const popularStations = popularQuery.data ?? [];
  const recentStations = history.slice(0, 3);

  const totalStations = useMemo(() => {
    const list = countriesQuery.data ?? [];
    return list.reduce((sum, c) => sum + (c.stationCount || 0), 0);
  }, [countriesQuery.data]);
  const totalCountries = countriesQuery.data?.length ?? 0;

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 md:p-6 lg:p-8">
      {/* Hero Banner */}
      <section className="glass-panel relative overflow-hidden rounded-3xl p-6 md:p-8">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <img
              src="/logo.png"
              alt="Tiya Radio"
              className="hidden h-20 w-20 shrink-0 object-contain drop-shadow-[0_4px_16px_rgba(34,211,238,0.25)] sm:block"
            />
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white md:text-3xl">
                {t('brand.name')}
              </h1>
              <p className="mt-1 text-sm text-cyan-300/90 md:text-base">
                {t('brand.tagline')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <AnimatedStationCounter
              totalStations={totalStations}
              totalCountries={totalCountries}
              isLoading={countriesQuery.isLoading}
            />
            <button
              type="button"
              onClick={() => void handleSurpriseMe()}
              className="tiya-accent-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg transition hover:opacity-95"
            >
              <Compass className="h-4 w-4" />
              {t('actions.surpriseMe')}
            </button>
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0b1326] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
            >
              <Search className="h-4 w-4 text-cyan-400" />
              {t('nav.explore')}
            </Link>
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative mt-6">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('search.placeholder')}
            aria-label={t('search.placeholder')}
            className="w-full rounded-2xl border border-slate-700/80 bg-[#060b19]/90 py-3.5 pr-28 pl-11 text-sm text-white placeholder-slate-400 focus:border-cyan-500/60 focus:outline-none"
          />
          <button
            type="submit"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-xl bg-cyan-500/15 px-4 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25"
          >
            {t('nav.explore')}
          </button>
        </form>

        {/* Quick Mood / Genre Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
            <Music2 className="h-3.5 w-3.5 text-cyan-400" />
            {t('nav.genres')}:
          </span>
          {QUICK_GENRES.map((g) => (
            <Link
              key={g.slug}
              to={`/genre/${encodeURIComponent(g.slug)}`}
              className="rounded-xl border border-slate-800 bg-[#0b1326]/90 px-3 py-1 text-xs font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-cyan-300"
            >
              {g.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Recently Played (if any) */}
      {recentStations.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-white">
              <History className="h-4 w-4 text-violet-400" />
              <span>{t('nav.recentlyPlayed')}</span>
            </h2>
            <Link
              to="/recently-played"
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              View all →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {recentStations.map((entry) => (
              <StationCard key={entry.stationId} station={entry.station} />
            ))}
          </div>
        </section>
      )}

      {/* Popular Worldwide */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-white">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <span>{t('pages.home.featured')}</span>
          </h2>
          <Link
            to="/explore"
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            {t('nav.explore')} →
          </Link>
        </div>

        {popularQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl bg-slate-800/40"
              />
            ))}
          </div>
        ) : popularStations.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
            {t('search.noResults')}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {popularStations.map((station) => (
              <StationCard key={station.id} station={station} />
            ))}
          </div>
        )}
      </section>

      {/* Popular Countries */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-white">
            <Flag className="h-4 w-4 text-cyan-400" />
            <span>{t('pages.home.popularCountries')}</span>
          </h2>
          <Link
            to="/countries"
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            {t('nav.countries')} →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {(countriesQuery.data ?? []).slice(0, 12).map((c) => (
            <Link
              key={c.code}
              to={`/country/${encodeURIComponent(c.code)}`}
              className="glass-card flex items-center gap-2.5 rounded-2xl p-3.5 transition hover:border-cyan-500/40 hover:bg-[#132040]"
            >
              <CountryFlag code={c.code} name={c.name} size="md" />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-white">
                  {c.name}
                </div>
                <div className="text-[11px] text-slate-400">
                  {c.stationCount.toLocaleString()}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
