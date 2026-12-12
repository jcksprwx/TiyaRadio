import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Heart,
  Info,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { StationAvatar } from '@/components/station/StationAvatar';
import { CountryFlag } from '@/components/ui/CountryFlag';
import { useFavoritesStore } from '@/stores/favoritesStore';
import { usePlayerStore } from '@/stores/playerStore';
import { radioService } from '@/services/radio/radioService';
import { cn } from '@/utils/cn';
import { AudioVisualizer } from './AudioVisualizer';

export function PersistentPlayer() {
  const { t } = useTranslation();
  const station = usePlayerStore((s) => s.currentStation);
  const status = usePlayerStore((s) => s.status);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const errorCategory = usePlayerStore((s) => s.errorCategory);
  const errorMessage = usePlayerStore((s) => s.errorMessage);
  const isExpanded = usePlayerStore((s) => s.isExpanded);

  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const playStation = usePlayerStore((s) => s.playStation);
  const stop = usePlayerStore((s) => s.stop);
  const retry = usePlayerStore((s) => s.retry);

  const handlePlayAlternative = async () => {
    if (!station) return;
    const alt = await radioService.getAlternativeHttpsStation(station);
    if (alt) {
      void playStation(alt);
    }
  };
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const setExpanded = usePlayerStore((s) => s.setExpanded);

  const isFav = useFavoritesStore((s) =>
    station ? s.favoriteIds.has(station.id) : false,
  );
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  if (!station && status === 'idle') {
    return null;
  }

  const isPlaying = status === 'playing';
  const isLoading = status === 'loading' || status === 'buffering';
  const isError = status === 'error';

  const displayError =
    errorCategory === 'mixed-content'
      ? t('player.insecureStream')
      : errorMessage;

  const locationText = station
    ? [station.city || station.region, station.country].filter(Boolean).join(', ')
    : '';

  return (
    <>
      {/* Expanded Full-Screen Player Overlay */}
      <AnimatePresence>
        {isExpanded && station && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#060b19]/98 p-6 backdrop-blur-2xl"
            role="dialog"
            aria-modal="true"
            aria-label={station.name}
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label={t('player.collapse')}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-slate-300 hover:text-white"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
              <span className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">
                {isPlaying ? t('player.live') : t(`player.${status}`, status)}
              </span>
              <Link
                to={`/station/${encodeURIComponent(station.id)}`}
                onClick={() => setExpanded(false)}
                aria-label={t('actions.viewDetails')}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-slate-300 hover:text-white"
              >
                <Info className="h-5 w-5" />
              </Link>
            </div>

            <div className="mx-auto flex max-w-md flex-col items-center text-center">
              <StationAvatar
                src={station.favicon}
                name={station.name}
                size="lg"
                className="h-28 w-28 rounded-3xl shadow-2xl shadow-cyan-500/10"
              />
              <h2 className="font-display mt-6 text-2xl font-bold text-white">
                {station.name}
              </h2>
              <p className="mt-1.5 flex items-center justify-center gap-1.5 text-sm text-slate-400">
                <CountryFlag
                  code={station.countryCode}
                  name={station.country}
                  size="sm"
                />
                <span>{locationText}</span>
              </p>

              <div className="mt-5">
                <AudioVisualizer active={isPlaying} />
              </div>

              {isError && displayError && (
                <div className="mt-5 flex flex-col items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
                  <div className="flex items-center gap-2 font-medium">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                    <span>{displayError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void retry()}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 px-3 py-1.5 font-medium text-rose-100 hover:bg-rose-500/30"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {t('actions.retry')}
                  </button>
                </div>
              )}

              <div className="mt-8 flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => void toggleFavorite(station)}
                  aria-label={
                    isFav
                      ? t('actions.removeFromFavorites')
                      : t('actions.addToFavorites')
                  }
                  className={cn(
                    'rounded-full border border-slate-800 p-3.5 transition',
                    isFav ? 'text-rose-400' : 'text-slate-400 hover:text-white',
                  )}
                >
                  <Heart className={cn('h-5 w-5', isFav && 'fill-current')} />
                </button>

                <button
                  type="button"
                  onClick={() => void togglePlayPause()}
                  aria-label={
                    isPlaying ? t('actions.pause') : t('actions.play')
                  }
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/30 transition hover:bg-cyan-300"
                >
                  {isLoading ? (
                    <Loader2 className="h-7 w-7 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-7 w-7" />
                  ) : (
                    <Play className="h-7 w-7 translate-x-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={stop}
                  aria-label={t('actions.stop')}
                  className="rounded-full border border-slate-800 p-3.5 text-slate-400 transition hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mx-auto flex w-full max-w-sm items-center gap-3">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? t('player.unmute') : t('player.mute')}
                className="text-slate-400 hover:text-white"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : volume}
                onChange={(e) => setVolume(Number.parseFloat(e.target.value))}
                aria-label={t('pages.settings.defaultVolume')}
                className="h-1.5 flex-1 cursor-pointer accent-cyan-400"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Bottom Player Bar */}
      {station && (
        <div
          className="fixed right-0 bottom-14 left-0 z-40 border-t border-slate-800/90 bg-[#080f21]/95 px-3 py-2.5 backdrop-blur-xl md:bottom-0 md:px-6"
          role="region"
          aria-label="Audio Player"
        >
          {isError && displayError && (
            <div className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200">
              <div className="flex items-center gap-2 truncate">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span className="truncate">{displayError}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {errorCategory === 'mixed-content' && (
                  <button
                    type="button"
                    onClick={() => void handlePlayAlternative()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-cyan-500/20 px-2.5 py-1 font-medium text-cyan-200 hover:bg-cyan-500/30"
                  >
                    Try Alternative
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void retry()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-rose-500/20 px-2 py-1 font-medium text-rose-100 hover:bg-rose-500/30"
                >
                  <RefreshCw className="h-3 w-3" />
                  {t('actions.retry')}
                </button>
              </div>
            </div>
          )}

          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            {/* Station Info */}
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <StationAvatar
                src={station.favicon}
                name={station.name}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/station/${encodeURIComponent(station.id)}`}
                    className="truncate text-sm font-semibold text-white hover:text-cyan-300"
                  >
                    {station.name}
                  </Link>
                  {isPlaying && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-cyan-300">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
                      {t('player.live')}
                    </span>
                  )}
                  {isLoading && (
                    <span className="shrink-0 text-[11px] text-amber-300">
                      {status === 'buffering'
                        ? t('player.buffering')
                        : t('player.loading')}
                    </span>
                  )}
                </div>
                <p className="flex items-center gap-1.5 truncate text-xs text-slate-400">
                  <CountryFlag
                    code={station.countryCode}
                    name={station.country}
                    size="xs"
                  />
                  <span className="truncate">{locationText}</span>
                </p>
              </div>
            </div>

            {/* Center Visualizer + Play/Pause */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:block">
                <AudioVisualizer active={isPlaying} />
              </div>

              <button
                type="button"
                onClick={() => void togglePlayPause()}
                aria-label={isPlaying ? t('actions.pause') : t('actions.play')}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20 transition hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 translate-x-0.5" />
                )}
              </button>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 md:flex">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? t('player.unmute') : t('player.mute')}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-white"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={muted ? 0 : volume}
                  onChange={(e) => setVolume(Number.parseFloat(e.target.value))}
                  aria-label={t('pages.settings.defaultVolume')}
                  className="h-1 w-24 cursor-pointer accent-cyan-400"
                />
              </div>

              <button
                type="button"
                onClick={() => void toggleFavorite(station)}
                aria-label={
                  isFav
                    ? t('actions.removeFromFavorites')
                    : t('actions.addToFavorites')
                }
                className={cn(
                  'rounded-lg p-2 transition hover:bg-white/5',
                  isFav ? 'text-rose-400' : 'text-slate-400 hover:text-white',
                )}
              >
                <Heart className={cn('h-4 w-4', isFav && 'fill-current')} />
              </button>

              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label={t('player.expand')}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <ChevronUp className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={stop}
                aria-label={t('actions.stop')}
                className="hidden rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white sm:inline-flex"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
