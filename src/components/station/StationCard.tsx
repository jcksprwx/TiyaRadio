import { Heart, Loader2, Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { RadioStation, StationHealthStatus } from '@/types/radio';
import { CountryFlag } from '@/components/ui/CountryFlag';
import { useFavoritesStore } from '@/stores/favoritesStore';
import { usePlayerStore } from '@/stores/playerStore';
import { cn } from '@/utils/cn';
import { HealthBadge } from './HealthBadge';
import { StationAvatar } from './StationAvatar';

interface StationCardProps {
  station: RadioStation;
  compact?: boolean;
  localHealth?: StationHealthStatus;
}

export function StationCard({
  station,
  compact = false,
  localHealth,
}: StationCardProps) {
  const { t } = useTranslation();
  const currentId = usePlayerStore((s) => s.currentStation?.id);
  const status = usePlayerStore((s) => s.status);
  const playStation = usePlayerStore((s) => s.playStation);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);

  const isFav = useFavoritesStore((s) => s.favoriteIds.has(station.id));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  const isCurrent = currentId === station.id;
  const isPlaying = isCurrent && status === 'playing';
  const isLoading = isCurrent && (status === 'loading' || status === 'buffering');

  const derivedHealth: StationHealthStatus =
    localHealth ??
    (station.lastCheckOk === true
      ? 'online'
      : station.lastCheckOk === false
        ? 'offline'
        : 'unverified');

  const handlePlayClick = () => {
    if (isCurrent) {
      void togglePlayPause();
    } else {
      void playStation(station);
    }
  };

  const locationText = [station.city || station.region, station.country]
    .filter(Boolean)
    .join(', ');

  return (
    <article
      className={cn(
        'group glass-card flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-all hover:border-cyan-500/35 hover:bg-[#132040]/85',
        isCurrent && 'border-cyan-400/50 bg-[#132347]/90 ring-1 ring-cyan-400/20',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={handlePlayClick}
          aria-label={
            isPlaying
              ? `${t('actions.pause')} ${station.name}`
              : `${t('actions.play')} ${station.name}`
          }
          className="relative flex shrink-0 items-center justify-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <StationAvatar
            src={station.favicon}
            name={station.name}
            size={compact ? 'sm' : 'md'}
          />
          <span
            className={cn(
              'absolute inset-0 flex items-center justify-center rounded-xl bg-slate-950/65 text-white transition-opacity',
              isCurrent
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
            )}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4 text-cyan-300" />
            ) : (
              <Play className="h-4 w-4 translate-x-0.5 text-cyan-300" />
            )}
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <Link
            to={`/station/${encodeURIComponent(station.id)}`}
            className="block truncate text-sm font-semibold text-slate-100 transition hover:text-cyan-300"
          >
            {station.name}
          </Link>
          <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
            <CountryFlag
              code={station.countryCode}
              name={station.country}
              size="xs"
            />
            <span className="truncate">{locationText}</span>
          </div>

          {!compact && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <HealthBadge status={derivedHealth} />
              {station.codec && (
                <span className="rounded-md bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                  {station.codec}
                  {station.bitrate ? ` · ${station.bitrate}k` : ''}
                </span>
              )}
              {station.genres?.slice(0, 2).map((g) => (
                <Link
                  key={g}
                  to={`/genre/${encodeURIComponent(g)}`}
                  className="rounded-md bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300 hover:bg-cyan-500/20"
                >
                  {g}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => void toggleFavorite(station)}
          aria-label={
            isFav
              ? t('actions.removeFromFavorites')
              : t('actions.addToFavorites')
          }
          className={cn(
            'rounded-xl p-2 transition hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400',
            isFav ? 'text-rose-400' : 'text-slate-400 hover:text-slate-200',
          )}
        >
          <Heart className={cn('h-4 w-4', isFav && 'fill-current')} />
        </button>
      </div>
    </article>
  );
}
