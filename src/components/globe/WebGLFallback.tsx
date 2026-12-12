import { Compass, Globe2, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function WebGLFallback({ onSurpriseMe }: { onSurpriseMe?: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border border-slate-800/80 bg-gradient-to-b from-[#0b1326] to-[#060b19] p-8 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/30">
        <Globe2 className="h-8 w-8" />
      </div>
      <h2 className="font-display text-xl font-semibold text-white">
        {t('globe.webglFallbackTitle')}
      </h2>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        {t('globe.webglFallbackDesc')}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-medium text-slate-950 transition hover:bg-cyan-400"
        >
          <Search className="h-4 w-4" />
          {t('nav.explore')}
        </Link>
        <Link
          to="/countries"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
        >
          {t('nav.countries')}
        </Link>
        {onSurpriseMe && (
          <button
            type="button"
            onClick={onSurpriseMe}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/15 px-4 py-2.5 text-sm font-medium text-violet-200 transition hover:bg-violet-500/25"
          >
            <Compass className="h-4 w-4" />
            {t('actions.surpriseMe')}
          </button>
        )}
      </div>
    </div>
  );
}
