import { useQuery } from '@tanstack/react-query';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { StationCard } from '@/components/station/StationCard';
import { useDebounce } from '@/hooks/useDebounce';
import { radioService } from '@/services/radio/radioService';
import { useDiscoveryStore } from '@/stores/discoveryStore';
import type { StationSortOption } from '@/types/radio';

export function ExplorePage() {
  const { t } = useTranslation();
  const [urlParams, setUrlParams] = useSearchParams();
  const filters = useDiscoveryStore((s) => s.filters);
  const setFilters = useDiscoveryStore((s) => s.setFilters);
  const resetFilters = useDiscoveryStore((s) => s.resetFilters);

  const [localQuery, setLocalQuery] = useState(
    urlParams.get('q') ?? filters.query ?? '',
  );
  const debouncedQuery = useDebounce(localQuery, 350);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const qFromUrl = urlParams.get('q');
    if (qFromUrl !== null && qFromUrl !== localQuery) {
      setLocalQuery(qFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setFilters({ query: debouncedQuery, page: 1 });
    if (debouncedQuery) {
      setUrlParams({ q: debouncedQuery }, { replace: true });
    } else {
      setUrlParams({}, { replace: true });
    }
  }, [debouncedQuery, setFilters, setUrlParams]);

  const countriesQuery = useQuery({
    queryKey: ['countries'],
    queryFn: ({ signal }) => radioService.getCountries(signal),
    staleTime: 1000 * 60 * 60,
  });

  const genresQuery = useQuery({
    queryKey: ['genres'],
    queryFn: ({ signal }) => radioService.getGenres(60, signal),
    staleTime: 1000 * 60 * 60,
  });

  const searchQuery = useQuery({
    queryKey: ['explore-stations', filters],
    queryFn: ({ signal }) => radioService.searchStations(filters, signal),
    staleTime: 1000 * 60 * 3,
  });

  const stations = searchQuery.data?.stations ?? [];
  const page = filters.page ?? 1;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {t('nav.explore')}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {t('search.resultsCount', { count: stations.length })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0b1326] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
          >
            <Filter className="h-3.5 w-3.5 text-cyan-400" />
            Filters
          </button>

          <select
            value={filters.sort ?? 'votes'}
            onChange={(e) =>
              setFilters({ sort: e.target.value as StationSortOption, page: 1 })
            }
            aria-label="Sort stations"
            className="rounded-xl border border-slate-800 bg-[#0b1326] px-3 py-2 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="votes">Most Popular</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
            <option value="bitrate">Highest Bitrate</option>
            <option value="recent">Recently Checked</option>
            <option value="country">Country</option>
          </select>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          placeholder={t('search.placeholder')}
          className="w-full rounded-2xl border border-slate-800 bg-[#0b1326] py-3 pr-4 pl-11 text-sm text-white placeholder-slate-500 focus:border-cyan-500/60 focus:outline-none"
        />
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="glass-panel grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={filters.countryCode ?? ''}
            onChange={(e) =>
              setFilters({ countryCode: e.target.value || undefined, page: 1 })
            }
            aria-label="Filter by country"
            className="rounded-xl border border-slate-800 bg-[#060b19] px-3 py-2 text-xs text-slate-200"
          >
            <option value="">All Countries</option>
            {(countriesQuery.data ?? []).map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.stationCount})
              </option>
            ))}
          </select>

          <select
            value={filters.genre ?? ''}
            onChange={(e) =>
              setFilters({ genre: e.target.value || undefined, page: 1 })
            }
            aria-label="Filter by genre"
            className="rounded-xl border border-slate-800 bg-[#060b19] px-3 py-2 text-xs text-slate-200"
          >
            <option value="">All Genres</option>
            {(genresQuery.data ?? []).map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.name} ({g.stationCount})
              </option>
            ))}
          </select>

          <select
            value={filters.codec ?? ''}
            onChange={(e) =>
              setFilters({ codec: e.target.value || undefined, page: 1 })
            }
            aria-label="Filter by codec"
            className="rounded-xl border border-slate-800 bg-[#060b19] px-3 py-2 text-xs text-slate-200"
          >
            <option value="">All Codecs</option>
            <option value="MP3">MP3</option>
            <option value="AAC">AAC</option>
            <option value="OGG">OGG</option>
          </select>

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={Boolean(filters.onlineOnly)}
                onChange={(e) =>
                  setFilters({ onlineOnly: e.target.checked, page: 1 })
                }
                className="accent-cyan-400"
              />
              Online only
            </label>

            <button
              type="button"
              onClick={() => {
                setLocalQuery('');
                resetFilters();
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 hover:bg-cyan-500/10"
            >
              <RotateCcw className="h-3 w-3" />
              {t('actions.clearFilters')}
            </button>
          </div>
        </div>
      )}

      {/* Results Grid */}
      {searchQuery.isError ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-200">
          <p>Unable to load stations from directory.</p>
          <button
            type="button"
            onClick={() => void searchQuery.refetch()}
            className="mt-3 rounded-xl bg-rose-500/20 px-4 py-2 text-xs font-medium hover:bg-rose-500/30"
          >
            {t('actions.retry')}
          </button>
        </div>
      ) : searchQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-slate-800/40"
            />
          ))}
        </div>
      ) : stations.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
          {t('search.noResults')}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {stations.map((station) => (
            <StationCard key={station.id} station={station} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {stations.length > 0 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setFilters({ page: Math.max(1, page - 1) })}
            className="rounded-xl border border-slate-800 bg-[#0b1326] px-4 py-2 text-xs font-medium text-slate-200 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-400">Page {page}</span>
          <button
            type="button"
            disabled={stations.length < (filters.limit ?? 30)}
            onClick={() => setFilters({ page: page + 1 })}
            className="rounded-xl border border-slate-800 bg-[#0b1326] px-4 py-2 text-xs font-medium text-slate-200 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
