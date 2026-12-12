import { Radio } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils/cn';

interface StationAvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-9 w-9 rounded-lg',
  md: 'h-11 w-11 rounded-xl',
  lg: 'h-16 w-16 rounded-2xl',
};

export function StationAvatar({
  src,
  name,
  size = 'md',
  className,
}: StationAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex shrink-0 items-center justify-center bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-cyan-300 ring-1 ring-white/10',
          SIZE_CLASSES[size],
          className,
        )}
        aria-hidden="true"
      >
        <Radio className={size === 'lg' ? 'h-7 w-7' : 'h-4 w-4'} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(
        'shrink-0 bg-slate-900 object-cover ring-1 ring-white/10',
        SIZE_CLASSES[size],
        className,
      )}
    />
  );
}
