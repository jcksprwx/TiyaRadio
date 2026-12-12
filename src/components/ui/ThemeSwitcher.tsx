import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Palette, Sun } from 'lucide-react';
import { useSettingsStore } from '@/stores/settingsStore';
import type { ColorTheme } from '@/types/radio';
import { cn } from '@/utils/cn';

export const COLOR_THEMES: Array<{
  id: ColorTheme;
  label: string;
  swatch: string;
}> = [
  { id: 'midnight-cyan', label: 'Cyan', swatch: '#22d3ee' },
  { id: 'aurora-emerald', label: 'Emerald', swatch: '#10b981' },
  { id: 'sunset-amber', label: 'Sunset', swatch: '#f59e0b' },
  { id: 'royal-indigo', label: 'Indigo', swatch: '#818cf8' },
];

export function AnimatedModeToggle({ compact = false }: { compact?: boolean }) {
  const colorMode = useSettingsStore((s) => s.settings.colorMode);
  const toggleColorMode = useSettingsStore((s) => s.toggleColorMode);
  const isDark = colorMode === 'dark';

  return (
    <button
      type="button"
      onClick={() => void toggleColorMode()}
      role="switch"
      aria-checked={!isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'relative inline-flex items-center rounded-full border p-1 transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400',
        isDark
          ? 'border-slate-700/80 bg-slate-900/90'
          : 'border-amber-300/80 bg-amber-100/90',
        compact ? 'h-8 w-14' : 'h-9 w-16',
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={cn(
          'flex items-center justify-center rounded-full shadow-md',
          compact ? 'h-6 w-6' : 'h-7 w-7',
          isDark
            ? 'ml-0 bg-slate-800 text-cyan-300'
            : 'ml-auto bg-amber-400 text-slate-950',
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="moon"
              initial={{ rotate: -60, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 60, opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.2 }}
              className="flex items-center justify-center"
            >
              <Moon className="h-3.5 w-3.5" />
            </motion.span>
          ) : (
            <motion.span
              key="sun"
              initial={{ rotate: 60, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: -60, opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.2 }}
              className="flex items-center justify-center"
            >
              <Sun className="h-3.5 w-3.5" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
    </button>
  );
}

export function ThemePalettePicker() {
  const colorTheme = useSettingsStore((s) => s.settings.colorTheme);
  const setColorTheme = useSettingsStore((s) => s.setColorTheme);

  return (
    <div className="flex items-center gap-2">
      <Palette className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
      <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Color theme">
        {COLOR_THEMES.map((theme) => {
          const active = colorTheme === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${theme.label} theme`}
              title={theme.label}
              onClick={() => void setColorTheme(theme.id)}
              className={cn(
                'relative h-5 w-5 rounded-full transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400',
                active && 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900',
              )}
              style={{ backgroundColor: theme.swatch }}
            />
          );
        })}
      </div>
    </div>
  );
}
