import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  variant?: 'dark' | 'light';
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function Logo({ className, variant = 'dark', showWordmark = true, size = 'md' }: LogoProps) {
  const color = variant === 'dark' ? '#101114' : '#FFFFFF';
  const accent = '#FF702E';
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 44 : 36;
  const wordSize = size === 'sm' ? 18 : size === 'lg' ? 30 : 24;
  const subSize = size === 'sm' ? 8 : size === 'lg' ? 11 : 9;

  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)} aria-label="موبی‌تل">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="10" y="4" width="24" height="40" rx="7" fill={color} />
        <rect x="13" y="9" width="18" height="26" rx="3" fill={variant === 'dark' ? '#2A2C32' : '#3A3C42'} />
        <circle cx="28" cy="28" r="7" fill={accent} />
        <circle cx="28" cy="28" r="3" fill="#fff" fillOpacity="0.35" />
        <rect x="20" y="38.5" width="4" height="2" rx="1" fill={variant === 'dark' ? '#6B6D73' : '#9A9CA2'} />
      </svg>
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: wordSize,
              fontWeight: 800,
              letterSpacing: '0.06em',
              color,
              lineHeight: 1,
            }}
          >
            MOBI<span style={{ color: accent }}>TEL</span>
          </span>
          <span
            style={{
              fontFamily: "'Vazirmatn', sans-serif",
              fontSize: subSize,
              fontWeight: 500,
              letterSpacing: '0.28em',
              color: variant === 'dark' ? '#858991' : '#A8ABB2',
              marginTop: 5,
              paddingRight: 2,
            }}
          >
            موبی‌تل
          </span>
        </div>
      )}
    </div>
  );
}
