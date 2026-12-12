import { useQuery } from '@tanstack/react-query';
import { Music2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { radioService } from '@/services/radio/radioService';

const FEATURED_CATEGORIES = [
  { slug: 'music', label: 'Music' },
  { slug: 'pop', label: 'Pop' },
  { slug: 'rock', label: 'Rock' },
  { slug: 'classical', label: 'Classical' },
  { slug: 'jazz', label: 'Jazz' },
  { slug: 'electronic', label: 'Electronic' },
  { slug: 'hip-hop', label: 'Hip-Hop' },
  { slug: 'news', label: 'News' },
  { slug: 'sports', label: 'Sports' },
  { slug: 'talk', label: 'Talk' },
  { slug: 'christian', label: 'Religious' },
  { slug: 'folk', label: 'Folk' },
  { slug: 'bollywood', label: 'Regional & Bollywood' },
];

export function GenresPage() {
  const { t } = useTranslation();

  const { data: genres = [], isLoading } = useQuery({
    queryKey: ['genres'],
    queryFn: ({ signal }) => radioService.getGenres(80, signal),
    staleTime: 1000 * 60 * 60,
  });

  const countBySlug = new Map(genres.map((g) => [g.slug, g.stationCount]));

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 md:p-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          {t('pages.genres.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {t('pages.genres.subtitle')}
        </p>
      </div>

      {/* Featured Categories */}
      <section>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {FEATURED_CATEGORIES.map((cat) => {
            const count = countBySlug.get(cat.slug);
            return (
              <Link
                key={cat.slug}
                to={`/genre/${encodeURIComponent(cat.slug)}`}
                className="glass-card flex flex-col justify-between rounded-2xl p-4 transition hover:border-cyan-500/40 hover:bg-[#132040]"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                  <Music2 className="h-4 w-4" />
                </div>
                <div className="mt-4">
                  <div className="text-sm font-semibold text-white">
                    {cat.label}
                  </div>
                  {count !== undefined && (
                    <div className="mt-0.5 text-xs text-slate-400">
                      {count.toLocaleString()} stations
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* All Provider Tags */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-semibold text-white">
          Popular Tags
        </h2>
        {isLoading ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 18 }).map((_, i) => (
              <div
                key={i}
                className="h-8 w-24 animate-pulse rounded-xl bg-slate-800/40"
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <Link
                key={g.slug}
                to={`/genre/${encodeURIComponent(g.slug)}`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0b1326] px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-500/40 hover:text-cyan-300"
              >
                <span>{g.name}</span>
                <span className="text-[11px] text-slate-500">
                  {g.stationCount.toLocaleString()}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
