import React, { useEffect, useRef, useState } from 'react';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

const revealCallbacks = new WeakMap<Element, () => void>();
let sharedObserver: IntersectionObserver | null = null;

function getSharedRevealObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
    return null;
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            const cb = revealCallbacks.get(entry.target);
            if (cb) {
              revealCallbacks.delete(entry.target);
              sharedObserver?.unobserve(entry.target);
              cb();
            }
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' },
    );
  }
  return sharedObserver;
}

/**
 * Lightweight scroll-triggered entrance wrapper backed by a single shared IntersectionObserver.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !('IntersectionObserver' in window);
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 60) {
      setVisible(true);
      return;
    }

    const observer = getSharedRevealObserver();
    if (!observer) {
      setVisible(true);
      return;
    }

    revealCallbacks.set(el, () => setVisible(true));
    observer.observe(el);

    const safetyTimer = window.setTimeout(() => {
      revealCallbacks.delete(el);
      observer.unobserve(el);
      setVisible(true);
    }, 1100 + delayMs);

    return () => {
      revealCallbacks.delete(el);
      observer.unobserve(el);
      window.clearTimeout(safetyTimer);
    };
  }, [delayMs, visible]);

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`reveal-base ${visible ? 'reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
