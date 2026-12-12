import { useTranslation } from 'react-i18next';
import type { StationHealthStatus } from '@/types/radio';
import { cn } from '@/utils/cn';

interface HealthBadgeProps {
  status: StationHealthStatus;
  className?: string;
}

const STATUS_STYLES: Record<StationHealthStatus, string> = {
  online: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  offline: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  unverified: 'border-slate-600/40 bg-slate-800/60 text-slate-300',
  'unsupported-format': 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  'connection-error': 'border-orange-500/30 bg-orange-500/10 text-orange-300',
};

const DOT_STYLES: Record<StationHealthStatus, string> = {
  online: 'bg-emerald-400',
  offline: 'bg-rose-400',
  unverified: 'bg-slate-400',
  'unsupported-format': 'bg-amber-400',
  'connection-error': 'bg-orange-400',
};

export function HealthBadge({ status, className }: HealthBadgeProps) {
  const { t } = useTranslation();

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium',
        STATUS_STYLES[status],
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', DOT_STYLES[status])} />
      {t(`health.${status}`)}
    </span>
  );
}
