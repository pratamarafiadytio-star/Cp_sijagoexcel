import React, { useEffect, useRef, useState } from 'react';

export type RevealDirection = 'left' | 'right' | 'up';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  direction?: RevealDirection;
  ready?: boolean;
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
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight - 20) {
            const cb = revealCallbacks.get(entry.target);
            if (cb) {
              revealCallbacks.delete(entry.target);
              sharedObserver?.unobserve(entry.target);
              cb();
            }
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -36px 0px' },
    );
  }
  return sharedObserver;
}

const DIRECTION_CLASS: Record<RevealDirection, string> = {
  left: 'reveal-from-left',
  right: 'reveal-from-right',
  up: 'reveal-from-up',
};

/**
 * Smooth, unhurried scroll-triggered entrance wrapper backed by a single shared IntersectionObserver.
 * Defaults to a left-to-right glide so each section enters gracefully without rushing.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  direction = 'left',
  ready = true,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !('IntersectionObserver' in window);
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || visible || !ready) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 40) {
      const frame = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(frame);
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
    }, 1600 + delayMs);

    return () => {
      revealCallbacks.delete(el);
      observer.unobserve(el);
      window.clearTimeout(safetyTimer);
    };
  }, [delayMs, visible, ready]);

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`reveal-base ${DIRECTION_CLASS[direction]} ${visible ? 'reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
