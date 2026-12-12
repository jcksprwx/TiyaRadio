import { History, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StationCard } from '@/components/station/StationCard';
import { usePlayerStore } from '@/stores/playerStore';

export function RecentlyPlayedPage() {
  const { t, i18n } = useTranslation();
  const history = usePlayerStore((s) => s.history);
  const removeHistoryEntry = usePlayerStore((s) => s.removeHistoryEntry);
  const clearHistory = usePlayerStore((s) => s.clearHistory);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {t('pages.history.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {history.length} stations
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => void clearHistory()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('actions.clearHistory')}
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-2xl p-12 text-center">
          <History className="mb-3 h-8 w-8 text-slate-500" />
          <p className="max-w-sm text-sm text-slate-400">
            {t('pages.history.empty')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((entry) => (
            <div
              key={entry.stationId}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <div className="flex-1">
                <StationCard station={entry.station} />
              </div>
              <div className="flex items-center justify-between gap-3 px-2 sm:flex-col sm:items-end">
                <span className="text-[11px] text-slate-500">
                  {new Intl.DateTimeFormat(i18n.language || 'en', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(entry.playedAt))}
                </span>
                <button
                  type="button"
                  onClick={() => void removeHistoryEntry(entry.stationId)}
                  aria-label={`Remove ${entry.station.name} from history`}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
