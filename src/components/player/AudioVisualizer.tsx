import { motion } from 'framer-motion';

interface AudioVisualizerProps {
  active: boolean;
}

const BARS = [0.45, 0.85, 0.6, 1.0, 0.7, 0.5];

export function AudioVisualizer({ active }: AudioVisualizerProps) {
  return (
    <div
      className="flex h-5 items-end gap-0.5"
      aria-hidden="true"
    >
      {BARS.map((maxH, idx) => (
        <motion.span
          key={idx}
          className="w-1 rounded-full bg-gradient-to-t from-cyan-400 to-violet-400"
          animate={
            active
              ? {
                  height: ['25%', `${Math.round(maxH * 100)}%`, '30%'],
                }
              : { height: '22%' }
          }
          transition={
            active
              ? {
                  duration: 0.55 + idx * 0.1,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  ease: 'easeInOut',
                }
              : { duration: 0.2 }
          }
        />
      ))}
    </div>
  );
}
