import { Heart, Info, Radio, ShieldCheck, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function AboutPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <div className="glass-panel relative overflow-hidden rounded-3xl p-6 md:p-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <img
            src="/logo.png"
            alt="Tiya Radio"
            className="h-24 w-24 shrink-0 object-contain drop-shadow-[0_4px_16px_rgba(34,211,238,0.25)]"
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-white md:text-3xl">
              {t('brand.name')}
            </h1>
            <p className="mt-1 text-sm text-cyan-300">{t('brand.tagline')}</p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Website Designed by Rituraj</span>
            </div>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-slate-300">
          Tiya Radio is a fast, modern global internet radio discovery and live
          streaming Progressive Web App built to let anyone explore live
          broadcasts from every corner of the world—without accounts, ads, or
          tracking.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Radio className="h-4 w-4 text-cyan-400" />
            <span>Radio Directories & Providers</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Powered by the open-source Radio Browser community directory,
            enriched with official Akashvani (All India Radio) streams,
            OnlineRadioFM.in, and optional Radio Garden search integration. Live
            audio streams directly from each broadcaster&apos;s server.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
            <span>Privacy-First Local Storage</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Your favourites, recently played history, theme preferences, and
            language settings stay locally in your browser&apos;s IndexedDB. No
            login is required and no listening history is sent to external
            servers.
          </p>
        </div>
      </div>

      <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <Info className="h-4 w-4 shrink-0 text-cyan-400" />
          <span>
            Designed by <strong className="text-white">Rituraj</strong> ·
            Licensed under MIT
          </span>
        </div>
        <Link
          to="/explore"
          className="tiya-accent-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow transition hover:opacity-95"
        >
          <Heart className="h-3.5 w-3.5" />
          <span>Start Listening</span>
        </Link>
      </div>
    </div>
  );
}
