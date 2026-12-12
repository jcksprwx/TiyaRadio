import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowLeft,
  ExternalLink,
  Globe2,
  Heart,
  Loader2,
  MapPin,
  Pause,
  Play,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { HealthBadge } from '@/components/station/HealthBadge';
import { StationAvatar } from '@/components/station/StationAvatar';
import { checkStationHealth } from '@/features/station-health/healthService';
import { storageService } from '@/services/cache/indexedDb';
import { radioService } from '@/services/radio/radioService';
import { useFavoritesStore } from '@/stores/favoritesStore';
import { useGlobeStore } from '@/stores/globeStore';
import { usePlayerStore } from '@/stores/playerStore';
import type { StationHealthRecord } from '@/types/radio';
import { cn } from '@/utils/cn';
import { countryCodeToFlag } from '@/utils/geo';

export function StationDetailPage() {
  const { id = '' } = useParams();
  const decodedId = decodeURIComponent(id);
  const { t } = useTranslation();
  const navigate = useNavigate();

  const currentStation = usePlayerStore((s) => s.currentStation);
  const status = usePlayerStore((s) => s.status);
  const playStation = usePlayerStore((s) => s.playStation);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);

  const isFav = useFavoritesStore((s) => s.favoriteIds.has(decodedId));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const selectStation = useGlobeStore((s) => s.selectStation);

  const [healthRecord, setHealthRecord] = useState<StationHealthRecord | null>(
    null,
  );
  const [checkingHealth, setCheckingHealth] = useState(false);

  const stationQuery = useQuery({
    queryKey: ['station-detail', decodedId],
    queryFn: ({ signal }) => radioService.getStationById(decodedId, signal),
    enabled: Boolean(decodedId),
  });

  useEffect(() => {
    void storageService.getHealthRecord(decodedId).then((rec) => {
      if (rec) setHealthRecord(rec);
    });
  }, [decodedId]);

  const station = stationQuery.data;
  const isCurrent = currentStation?.id === station?.id;
  const isPlaying = isCurrent && status === 'playing';
  const isLoading = isCurrent && (status === 'loading' || status === 'buffering');

  const handleVerifyStream = async () => {
    if (!station) return;
    setCheckingHealth(true);
    try {
      const rec = await checkStationHealth(station);
      setHealthRecord(rec);
    } finally {
      setCheckingHealth(false);
    }
  };

  if (stationQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="h-64 animate-pulse rounded-3xl bg-slate-800/40" />
      </div>
    );
  }

  if (!station) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="glass-panel rounded-2xl p-10 text-center">
          <p className="text-slate-300">Station not found.</p>
          <Link
            to="/explore"
            className="mt-4 inline-block rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-950"
          >
            {t('nav.explore')}
          </Link>
        </div>
      </div>
    );
  }

  const effectiveHealth =
    healthRecord?.status ??
    (station.lastCheckOk === true
      ? 'online'
      : station.lastCheckOk === false
        ? 'offline'
        : 'unverified');

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0b1326] px-3 py-2 text-xs text-slate-300 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      <div className="glass-panel rounded-3xl p-6 md:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <StationAvatar
            src={station.favicon}
            name={station.name}
            size="lg"
            className="h-24 w-24 rounded-3xl"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <HealthBadge status={effectiveHealth} />
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
                {station.provider}
              </span>
            </div>

            <h1 className="font-display mt-2 text-2xl font-bold text-white md:text-3xl">
              {station.name}
            </h1>

            <p className="mt-1 flex items-center gap-2 text-sm text-slate-300">
              <span aria-hidden="true">
                {countryCodeToFlag(station.countryCode)}
              </span>
              <span>
                {[station.city || station.region, station.country]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              isCurrent ? void togglePlayPause() : void playStation(station)
            }
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-300"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 translate-x-0.5" />
            )}
            <span>{isPlaying ? t('actions.pause') : t('actions.play')}</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleFavorite(station)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition',
              isFav
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                : 'border-slate-700 bg-[#0b1326] text-slate-200 hover:border-cyan-500/40',
            )}
          >
            <Heart className={cn('h-4 w-4', isFav && 'fill-current')} />
            <span>
              {isFav
                ? t('actions.removeFromFavorites')
                : t('actions.addToFavorites')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleVerifyStream()}
            disabled={checkingHealth}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0b1326] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-cyan-500/40 disabled:opacity-50"
          >
            {checkingHealth ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Activity className="h-4 w-4 text-cyan-400" />
            )}
            <span>{t('actions.checkHealth')}</span>
          </button>

          {station.latitude !== undefined && station.longitude !== undefined && (
            <button
              type="button"
              onClick={() => {
                selectStation(station);
                navigate('/');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0b1326] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-cyan-500/40"
            >
              <Globe2 className="h-4 w-4 text-cyan-400" />
              <span>Locate on Globe</span>
            </button>
          )}
        </div>

        {/* Metadata Grid */}
        <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-6 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-400">Codec & Bitrate</dt>
            <dd className="mt-1 text-sm font-medium text-white">
              {station.codec || 'Unknown'}
              {station.bitrate ? ` · ${station.bitrate} kbps` : ''}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-slate-400">Languages</dt>
            <dd className="mt-1 text-sm font-medium text-white">
              {station.language?.length
                ? station.language.join(', ')
                : 'Not specified'}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-slate-400">Coordinates</dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-white">
              <MapPin className="h-3.5 w-3.5 text-cyan-400" />
              {station.latitude !== undefined && station.longitude !== undefined
                ? `${station.latitude.toFixed(2)}, ${station.longitude.toFixed(2)}`
                : 'No coordinates'}
            </dd>
          </div>

          {station.website && (
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-400">Station Website</dt>
              <dd className="mt-1">
                <a
                  href={station.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-cyan-300 hover:underline"
                >
                  <span className="truncate">{station.website}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              </dd>
            </div>
          )}
        </dl>

        {station.genres && station.genres.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {station.genres.map((g) => (
              <Link
                key={g}
                to={`/genre/${encodeURIComponent(g)}`}
                className="rounded-xl bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
              >
                {g}
              </Link>
            ))}
          </div>
        )}

        <p className="mt-6 text-xs text-slate-500">
          {t('health.disclaimer')}
          {healthRecord?.note ? ` (${healthRecord.note})` : ''}
        </p>
      </div>
    </div>
  );
}
