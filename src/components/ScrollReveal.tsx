import React, { useEffect, useRef, useState } from 'react';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const revealNow = () => setVisible(true);

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 60) {
      revealNow();
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      revealNow();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
            revealNow();
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.01, rootMargin: '80px 0px 80px 0px' },
    );

    observer.observe(el);

    // Safety fallback so scrolled content never remains invisible
    const timer = window.setTimeout(revealNow, 1100);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`reveal-base ${visible ? 'reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
