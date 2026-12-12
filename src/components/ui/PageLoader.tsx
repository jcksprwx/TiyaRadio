import { motion } from 'framer-motion';

interface PageLoaderProps {
  label?: string;
  fullScreen?: boolean;
}

const WAVE_BARS = [0.4, 0.9, 0.6, 1, 0.7, 0.5];

export function PageLoader({
  label = 'Tuning into the world...',
  fullScreen = false,
}: PageLoaderProps) {
  return (
    <div
      className={
        fullScreen
          ? 'tiya-app-bg fixed inset-0 z-50 flex flex-col items-center justify-center p-6'
          : 'flex min-h-[60vh] w-full flex-col items-center justify-center p-6'
      }
      role="status"
      aria-live="polite"
    >
      <div className="relative flex h-28 w-28 items-center justify-center">
        {/* Expanding Radio Signal Rings */}
        <motion.span
          className="absolute inset-0 rounded-full border border-cyan-400/35"
          style={{ borderColor: 'var(--tiya-accent)' }}
          animate={{ scale: [0.85, 1.35], opacity: [0.65, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
          aria-hidden="true"
        />
        <motion.span
          className="absolute inset-2 rounded-full border border-violet-400/35"
          style={{ borderColor: 'var(--tiya-accent-2)' }}
          animate={{ scale: [0.85, 1.25], opacity: [0.55, 0] }}
          transition={{
            duration: 1.8,
            repeat: Infinity,
            ease: 'easeOut',
            delay: 0.45,
          }}
          aria-hidden="true"
        />

        {/* Rotating Orbital Arc */}
        <motion.div
          className="absolute inset-3 rounded-full border-2 border-transparent"
          style={{
            borderTopColor: 'var(--tiya-accent)',
            borderRightColor: 'var(--tiya-accent-2)',
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
          aria-hidden="true"
        />

        {/* Center Logo */}
        <motion.img
          src="/logo.png"
          alt="Tiya Radio"
          className="relative h-14 w-14 object-contain drop-shadow-[0_4px_14px_rgba(34,211,238,0.35)]"
          animate={{ scale: [0.96, 1.04, 0.96] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      {/* Equalizer Wave */}
      <div className="mt-4 flex h-5 items-end gap-1" aria-hidden="true">
        {WAVE_BARS.map((maxH, idx) => (
          <motion.span
            key={idx}
            className="w-1 rounded-full"
            style={{
              backgroundImage:
                'linear-gradient(to top, var(--tiya-accent), var(--tiya-accent-2))',
            }}
            animate={{
              height: ['25%', `${Math.round(maxH * 100)}%`, '30%'],
            }}
            transition={{
              duration: 0.6 + idx * 0.08,
              repeat: Infinity,
              repeatType: 'reverse',
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      <p className="font-display mt-3 text-xs font-medium tracking-wide text-slate-400">
        {label}
      </p>
    </div>
  );
}
