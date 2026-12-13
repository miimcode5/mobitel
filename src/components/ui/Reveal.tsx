import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

type RevealVariant = 'up' | 'fade' | 'scale' | 'right' | 'left' | 'stagger';

interface RevealProps {
  children: ReactNode;
  className?: string;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  threshold?: number;
  once?: boolean;
  as?: 'div' | 'section' | 'article' | 'li';
}

export function Reveal({
  children,
  className,
  variant = 'up',
  delay = 0,
  duration = 700,
  threshold = 0.12,
  once = true,
  as: Tag = 'div',
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Respect reduced motion and fail-open
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        });
      },
      { threshold, rootMargin: '0px 0px -6% 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, threshold]);

  const style: CSSProperties = {
    ['--rv-delay' as string]: `${delay}ms`,
    ['--rv-duration' as string]: `${duration}ms`,
  };

  const variantClass =
    variant === 'fade' ? 'reveal-fade' :
    variant === 'scale' ? 'reveal-scale' :
    variant === 'right' ? 'reveal-right' :
    variant === 'left' ? 'reveal-left' :
    variant === 'stagger' ? 'reveal-stagger' :
    'reveal';

  return (
    <Tag
      ref={ref as any}
      className={cn(variantClass, visible && 'is-visible', className)}
      style={style}
    >
      {children}
    </Tag>
  );
}
