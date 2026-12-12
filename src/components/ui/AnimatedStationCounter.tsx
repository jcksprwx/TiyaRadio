import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface AnimatedStationCounterProps {
  totalStations: number;
  totalCountries: number;
  isLoading?: boolean;
}

export function AnimatedStationCounter({
  totalStations,
  totalCountries,
  isLoading = false,
}: AnimatedStationCounterProps) {
  const [displayCount, setDisplayCount] = useState(0);

  useEffect(() => {
    if (!totalStations || totalStations <= 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayCount(totalStations);
      return;
    }

    const durationMs = 1100;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayCount(Math.round(totalStations * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [totalStations]);

  return (
    <div className="inline-flex items-center gap-3 rounded-2xl border border-cyan-500/25 bg-[#060b19]/75 px-3.5 py-2 shadow-inner backdrop-blur-md">
      {/* Little Animated Globe */}
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
        <span
          className="absolute inset-0 animate-ping rounded-full bg-cyan-400/20"
          style={{ animationDuration: '2.8s' }}
          aria-hidden="true"
        />
        <motion.svg
          viewBox="0 0 36 36"
          className="relative h-8 w-8 text-cyan-400"
          animate={{ rotate: 360 }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="miniGlobeGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="rgba(34, 211, 238, 0.1)"
            stroke="url(#miniGlobeGrad)"
            strokeWidth="1.8"
          />
          <ellipse
            cx="18"
            cy="18"
            rx="7"
            ry="14"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.6"
            strokeWidth="1.2"
          />
          <path
            d="M4.5 18H31.5M7 11.5H29M7 24.5H29"
            stroke="currentColor"
            strokeOpacity="0.5"
            strokeWidth="1.1"
          />
          <circle cx="24" cy="12" r="1.8" fill="#22d3ee" />
          <circle cx="12" cy="21" r="1.5" fill="#a78bfa" />
        </motion.svg>
      </div>

      {/* Animated Counter */}
      <div className="leading-tight">
        {isLoading && totalStations === 0 ? (
          <div className="h-4 w-24 animate-pulse rounded bg-slate-700/60" />
        ) : (
          <div className="font-display text-base font-bold tabular-nums text-white">
            {displayCount.toLocaleString()}
          </div>
        )}
        <div className="text-[11px] font-medium text-slate-400">
          Live Stations{totalCountries > 0 ? ` · ${totalCountries} Countries` : ''}
        </div>
      </div>
    </div>
  );
}
