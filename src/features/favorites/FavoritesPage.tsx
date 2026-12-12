import { ArrowDownAZ, Download, Heart, Search, Upload } from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { StationCard } from '@/components/station/StationCard';
import { useFavoritesStore } from '@/stores/favoritesStore';

export function FavoritesPage() {
  const { t } = useTranslation();
  const favorites = useFavoritesStore((s) => s.favorites);
  const exportFavoritesJson = useFavoritesStore((s) => s.exportFavoritesJson);
  const importFavoritesJson = useFavoritesStore((s) => s.importFavoritesJson);

  const [query, setQuery] = useState('');
  const [sortAlpha, setSortAlpha] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = q
      ? favorites.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.country.toLowerCase().includes(q) ||
            (s.city && s.city.toLowerCase().includes(q)),
        )
      : [...favorites];

    if (sortAlpha) {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [favorites, query, sortAlpha]);

  const handleExport = () => {
    const json = exportFavoritesJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tiya-radio-favorites-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = await importFavoritesJson(text);
      setImportNotice(`Imported ${count} stations.`);
    } catch {
      setImportNotice('Invalid favourites JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {t('pages.favorites.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {favorites.length} saved stations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSortAlpha((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              sortAlpha
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-800 bg-[#0b1326] text-slate-300'
            }`}
          >
            <ArrowDownAZ className="h-3.5 w-3.5" />
            A–Z
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={favorites.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0b1326] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            {t('actions.export')}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0b1326] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
          >
            <Upload className="h-3.5 w-3.5" />
            {t('actions.import')}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
        </div>
      </div>

      {importNotice && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200">
          {importNotice}
        </div>
      )}

      {favorites.length > 0 && (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('pages.favorites.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-800 bg-[#0b1326] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-cyan-500/60 focus:outline-none"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-2xl p-12 text-center">
          <Heart className="mb-3 h-8 w-8 text-slate-500" />
          <p className="max-w-sm text-sm text-slate-400">
            {t('pages.favorites.empty')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((station) => (
            <StationCard key={station.id} station={station} />
          ))}
        </div>
      )}
    </div>
  );
}
