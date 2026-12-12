import { useQuery } from '@tanstack/react-query';
import { Compass, MapPin, Search, Sparkles } from 'lucide-react';
import { lazy, Suspense, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { StationCard } from '@/components/station/StationCard';
import { radioService } from '@/services/radio/radioService';
import { useDiscoveryStore } from '@/stores/discoveryStore';
import { useGlobeStore } from '@/stores/globeStore';
import { usePlayerStore } from '@/stores/playerStore';
import { countryCodeToFlag } from '@/utils/geo';

const GlobeCanvas = lazy(() =>
  import('@/components/globe/GlobeCanvas').then((m) => ({
    default: m.GlobeCanvas,
  })),
);

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');

  const nearbyStations = useGlobeStore((s) => s.nearbyStations);
  const selectedLocationLabel = useGlobeStore((s) => s.selectedLocationLabel);
  const selectStation = useGlobeStore((s) => s.selectStation);
  const playStation = usePlayerStore((s) => s.playStation);
  const recentRandomIds = useDiscoveryStore((s) => s.recentRandomIds);
  const addRandomId = useDiscoveryStore((s) => s.addRandomId);

  const globeQuery = useQuery({
    queryKey: ['globe-stations'],
    queryFn: ({ signal }) => radioService.getGlobeStations(350, signal),
    staleTime: 1000 * 60 * 10,
  });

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
    selectStation(station);
    void playStation(station);
  };

  const displayedStations =
    nearbyStations.length > 0 ? nearbyStations : (popularQuery.data ?? []);

  return (
    <div className="mx-auto flex h-full max-w-[1600px] flex-col gap-4 p-4 lg:flex-row lg:p-6">
      {/* Left/Center: Search + 3D Globe */}
      <section className="flex flex-1 flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('search.placeholder')}
              aria-label={t('search.placeholder')}
              className="w-full rounded-xl border border-slate-800 bg-[#0b1326] py-2.5 pr-4 pl-10 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500/60 focus:outline-none"
            />
          </form>

          <button
            type="button"
            onClick={() => void handleSurpriseMe()}
            className="hidden items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/15 px-4 py-2.5 text-sm font-medium text-violet-200 transition hover:bg-violet-500/25 sm:inline-flex"
          >
            <Compass className="h-4 w-4" />
            {t('actions.surpriseMe')}
          </button>
        </div>

        <div className="relative h-[420px] w-full sm:h-[520px] lg:h-[calc(100vh-11rem)]">
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center rounded-2xl border border-slate-800 bg-[#0b1326] text-sm text-slate-400">
                {t('globe.loading')}
              </div>
            }
          >
            <GlobeCanvas
              stations={globeQuery.data ?? []}
              isLoading={globeQuery.isLoading}
              onSurpriseMe={() => void handleSurpriseMe()}
            />
          </Suspense>
        </div>
      </section>

      {/* Right Discovery Panel */}
      <aside className="flex w-full shrink-0 flex-col gap-5 lg:w-96">
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-white">
              {nearbyStations.length > 0 ? (
                <>
                  <MapPin className="h-4 w-4 text-cyan-400" />
                  <span className="truncate">
                    {selectedLocationLabel || t('globe.nearbyTitle')}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-cyan-400" />
                  <span>{t('pages.home.featured')}</span>
                </>
              )}
            </h2>
            {nearbyStations.length > 0 && (
              <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-xs font-medium text-cyan-300">
                {nearbyStations.length}
              </span>
            )}
          </div>

          <p className="mt-1 text-xs text-slate-400">
            {t('globe.clickPrompt')}
          </p>

          <div className="mt-4 max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
            {popularQuery.isLoading && displayedStations.length === 0 ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-2xl bg-slate-800/50"
                />
              ))
            ) : displayedStations.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                {t('search.noResults')}
              </p>
            ) : (
              displayedStations.map((station) => (
                <StationCard key={station.id} station={station} compact />
              ))
            )}
          </div>
        </div>

        {/* Popular Countries Quick Chips */}
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-white">
              {t('pages.home.popularCountries')}
            </h2>
            <Link
              to="/countries"
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              {t('nav.countries')} →
            </Link>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {(countriesQuery.data ?? []).slice(0, 10).map((c) => (
              <Link
                key={c.code}
                to={`/country/${encodeURIComponent(c.code)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0b1326] px-2.5 py-1.5 text-xs text-slate-200 transition hover:border-cyan-500/40 hover:text-white"
              >
                <span aria-hidden="true">{countryCodeToFlag(c.code)}</span>
                <span>{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
