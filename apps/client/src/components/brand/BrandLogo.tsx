import { cn } from '@/lib/utils';

interface BrandLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function BrandLogo({ size = 24, showWordmark = true, className }: BrandLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer octagon/ring edges */}
        <g stroke="#E5B31B" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M50 10 L78 22 L90 50 L78 78 L50 90 L22 78 L10 50 L22 22 Z" />
          {/* Inner diamond/web edges */}
          <path d="M50 10 L68 32 L90 50 L68 68 L50 90 L32 68 L10 50 L32 32 Z" />
          <path d="M78 22 L68 32 M78 78 L68 68 M22 78 L32 68 M22 22 L32 32" />
          {/* Spokes to center node */}
          <path d="M68 32 L50 50 M68 68 L50 50 M32 68 L50 50 M32 32 L50 50" />
        </g>
        {/* Outer ring nodes */}
        <g fill="#E5B31B">
          <circle cx="50" cy="10" r="6.5" />
          <circle cx="78" cy="22" r="6.5" />
          <circle cx="90" cy="50" r="6.5" />
          <circle cx="78" cy="78" r="6.5" />
          <circle cx="50" cy="90" r="6.5" />
          <circle cx="22" cy="78" r="6.5" />
          <circle cx="10" cy="50" r="6.5" />
          <circle cx="22" cy="22" r="6.5" />
          {/* Inner web nodes */}
          <circle cx="32" cy="32" r="6" />
          <circle cx="68" cy="32" r="6" />
          <circle cx="68" cy="68" r="6" />
          <circle cx="32" cy="68" r="6" />
          {/* Center node */}
          <circle cx="50" cy="50" r="6.8" />
        </g>
      </svg>
      {showWordmark && (
        <span className="text-[16px] font-semibold tracking-tight text-zinc-100 leading-none">
          SourceMind
        </span>
      )}
    </span>
  );
}
