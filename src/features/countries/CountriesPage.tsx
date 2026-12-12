import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { radioService } from '@/services/radio/radioService';
import { countryCodeToFlag } from '@/utils/geo';

export function CountriesPage() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState('');

  const { data: countries = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['countries'],
    queryFn: ({ signal }) => radioService.getCountries(signal),
    staleTime: 1000 * 60 * 60,
  });

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [countries, filter]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          {t('pages.countries.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {t('pages.countries.subtitle')}
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={t('pages.countries.searchPlaceholder')}
          className="w-full rounded-xl border border-slate-800 bg-[#0b1326] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-cyan-500/60 focus:outline-none"
        />
      </div>

      {isError ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-200">
          <p>Unable to load countries.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 rounded-xl bg-rose-500/20 px-4 py-2 text-xs font-medium"
          >
            {t('actions.retry')}
          </button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-2xl bg-slate-800/40"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((country) => (
            <Link
              key={country.code}
              to={`/country/${encodeURIComponent(country.code)}`}
              className="glass-card flex items-center justify-between rounded-2xl p-4 transition hover:border-cyan-500/40 hover:bg-[#132040]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="text-2xl" aria-hidden="true">
                  {countryCodeToFlag(country.code)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">
                    {country.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    {t('pages.countries.stations', {
                      count: country.stationCount,
                    })}
                  </div>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {country.code}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
