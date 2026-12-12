import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { StationCard } from '@/components/station/StationCard';
import { CountryFlag } from '@/components/ui/CountryFlag';
import { radioService } from '@/services/radio/radioService';

export function CountryDetailPage() {
  const { countryCode = '' } = useParams();
  const { t } = useTranslation();
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [page, setPage] = useState(1);
  const limit = 60;
  const upperCode = countryCode.toUpperCase();

  const stationsQuery = useQuery({
    queryKey: ['country-stations', upperCode, page, selectedCity],
    queryFn: ({ signal }) =>
      radioService.searchStations(
        {
          countryCode: upperCode,
          city: selectedCity || undefined,
          query: selectedCity === 'Assam' ? 'Assam' : undefined,
          page: selectedCity ? 1 : page,
          limit,
          sort: 'votes',
        },
        signal,
      ),
    enabled: Boolean(upperCode),
    staleTime: 1000 * 60 * 5,
  });

  const stations = useMemo(
    () => stationsQuery.data?.stations ?? [],
    [stationsQuery.data],
  );
  const countryName = stations[0]?.country || upperCode;

  const cities = useMemo(() => {
    const set = new Set<string>();
    if (upperCode === 'IN') {
      set.add('Assam');
    }
    for (const s of stations) {
      if (s.region) set.add(s.region);
      if (s.city && s.city !== s.region) set.add(s.city);
    }
    return Array.from(set).slice(0, 24);
  }, [stations, upperCode]);

  const filtered = selectedCity
    ? stations.filter(
        (s) =>
          s.city?.toLowerCase() === selectedCity.toLowerCase() ||
          s.region?.toLowerCase() === selectedCity.toLowerCase() ||
          s.genres?.some((g) => g.toLowerCase() === selectedCity.toLowerCase()),
      )
    : stations;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex items-center gap-3">
        <Link
          to="/countries"
          className="rounded-xl border border-slate-800 bg-[#0b1326] p-2 text-slate-300 hover:text-white"
          aria-label="Back to countries"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex items-center gap-3">
          <CountryFlag code={upperCode} name={countryName} size="lg" />
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              {countryName}
            </h1>
            <p className="text-xs text-slate-400">
              {t('pages.countries.stations', { count: filtered.length })} · Page {page}
            </p>
          </div>
        </div>
      </div>

      {cities.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCity('')}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              selectedCity === ''
                ? 'bg-cyan-500 text-slate-950'
                : 'border border-slate-800 bg-[#0b1326] text-slate-300 hover:text-white'
            }`}
          >
            All Regions
          </button>
          {cities.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setSelectedCity(city)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                selectedCity === city
                  ? 'bg-cyan-500 text-slate-950'
                  : 'border border-slate-800 bg-[#0b1326] text-slate-300 hover:text-white'
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      )}

      {stationsQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-slate-800/40"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
          {t('search.noResults')}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((station) => (
              <StationCard key={station.id} station={station} />
            ))}
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setSelectedCity('');
                setPage((p) => Math.max(1, p - 1));
              }}
              className="rounded-xl border border-slate-800 bg-[#0b1326] px-4 py-2 text-xs font-medium text-slate-200 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-slate-400">Page {page}</span>
            <button
              type="button"
              disabled={stations.length < 40}
              onClick={() => {
                setSelectedCity('');
                setPage((p) => p + 1);
              }}
              className="rounded-xl border border-slate-800 bg-[#0b1326] px-4 py-2 text-xs font-medium text-slate-200 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
