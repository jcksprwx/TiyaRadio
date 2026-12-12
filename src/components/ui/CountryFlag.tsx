import { Globe2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils/cn';

interface CountryFlagProps {
  code?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-3 w-4 rounded-[2px]',
  sm: 'h-3.5 w-5 rounded-[3px]',
  md: 'h-5 w-7 rounded',
  lg: 'h-7 w-10 rounded-md',
};

export function CountryFlag({
  code,
  name,
  size = 'md',
  className,
}: CountryFlagProps) {
  const [failed, setFailed] = useState(false);
  const cleanCode = code?.trim().toLowerCase();
  const isValid = Boolean(cleanCode && /^[a-z]{2}$/.test(cleanCode));

  if (!isValid || failed) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center bg-slate-800 text-[10px] font-semibold text-slate-400 ring-1 ring-white/10',
          SIZE_CLASSES[size],
          className,
        )}
        aria-hidden="true"
      >
        <Globe2 className="h-3 w-3" />
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${cleanCode}.png`}
      srcSet={`https://flagcdn.com/w80/${cleanCode}.png 2x`}
      alt={name ? `${name} flag` : `${cleanCode!.toUpperCase()} flag`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(
        'inline-block shrink-0 object-cover shadow-sm ring-1 ring-white/10',
        SIZE_CLASSES[size],
        className,
      )}
    />
  );
}
