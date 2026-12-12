import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { StationCard } from '@/components/station/StationCard';
import { radioService } from '@/services/radio/radioService';

export function GenreDetailPage() {
  const { genre = '' } = useParams();
  const { t } = useTranslation();
  const decoded = decodeURIComponent(genre);

  const query = useQuery({
    queryKey: ['genre-stations', decoded],
    queryFn: ({ signal }) =>
      radioService.searchStations(
        { genre: decoded, limit: 48, sort: 'votes' },
        signal,
      ),
    enabled: Boolean(decoded),
    staleTime: 1000 * 60 * 5,
  });

  const stations = query.data?.stations ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex items-center gap-3">
        <Link
          to="/genres"
          className="rounded-xl border border-slate-800 bg-[#0b1326] p-2 text-slate-300 hover:text-white"
          aria-label="Back to genres"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-bold text-white capitalize">
            {decoded}
          </h1>
          <p className="text-xs text-slate-400">
            {t('search.resultsCount', { count: stations.length })}
          </p>
        </div>
      </div>

      {query.isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-slate-800/40"
            />
          ))}
        </div>
      ) : stations.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
          {t('search.noResults')}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {stations.map((station) => (
            <StationCard key={station.id} station={station} />
          ))}
        </div>
      )}
    </div>
  );
}
