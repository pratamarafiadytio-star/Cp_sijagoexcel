import React, { useEffect, useRef, useState } from 'react';

export type RevealDirection = 'left' | 'right' | 'up' | 'blur' | 'blur-left' | 'blur-right';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  direction?: RevealDirection;
  ready?: boolean;
  /** When false (default), smoothly fades out when leaving the viewport and glides back in on scroll. */
  once?: boolean;
}

interface ObserverEntryConfig {
  onChange: (isVisible: boolean) => void;
  once: boolean;
  isVisible: boolean;
}

const revealConfigs = new WeakMap<Element, ObserverEntryConfig>();
let sharedObserver: IntersectionObserver | null = null;

function getSharedRevealObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
    return null;
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const cfg = revealConfigs.get(entry.target);
          if (!cfg) continue;

          const elHeight = entry.boundingClientRect.height || 1;
          const visiblePx = entry.intersectionRect.height;
          const enterPx = Math.min(elHeight * 0.14, 90);
          const exitPx = Math.min(elHeight * 0.11, 72);

          const isAboveViewport = entry.boundingClientRect.bottom <= 60;

          if (!cfg.isVisible && (isAboveViewport || (entry.isIntersecting && visiblePx >= enterPx))) {
            cfg.isVisible = true;
            cfg.onChange(true);
            if (cfg.once) {
              revealConfigs.delete(entry.target);
              sharedObserver?.unobserve(entry.target);
            }
          } else if (cfg.isVisible && !cfg.once && (!entry.isIntersecting || visiblePx < exitPx)) {
            // Only fade out when leaving the bottom of the viewport (scrolling up);
            // elements already passed above stay calm & visible so scrolling up isn't distracting.
            const isLeavingBottom = entry.boundingClientRect.top >= window.innerHeight * 0.45;
            if (isLeavingBottom) {
              cfg.isVisible = false;
              cfg.onChange(false);
            }
          }
        }
      },
      {
        threshold: [0, 0.05, 0.1, 0.14, 0.2, 0.3],
        rootMargin: '-60px 0px -60px 0px',
      },
    );
  }
  return sharedObserver;
}

const DIRECTION_CLASS: Record<RevealDirection, string> = {
  left: 'reveal-from-left',
  right: 'reveal-from-right',
  up: 'reveal-from-up',
  blur: 'reveal-from-blur',
  'blur-left': 'reveal-from-blur-left',
  'blur-right': 'reveal-from-blur-right',
};

/**
 * Smooth, unhurried directional reveal with both fade-in (left-to-right default)
 * and fade-out when leaving the viewport.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  direction = 'left',
  ready = true,
  once = false,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !('IntersectionObserver' in window);
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || !ready) return;

    const observer = getSharedRevealObserver();
    if (!observer) {
      setVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    const visibleTop = Math.max(rect.top, 60);
    const visibleBottom = Math.min(rect.bottom, window.innerHeight - 60);
    const visiblePx = Math.max(0, visibleBottom - visibleTop);
    const enterPx = Math.min((rect.height || 1) * 0.14, 90);
    const alreadyPassedAbove = rect.bottom <= 60;
    const inViewNow = visiblePx >= enterPx;
    const initiallyVisible = alreadyPassedAbove || inViewNow;

    if (once && initiallyVisible) {
      if (alreadyPassedAbove) {
        setVisible(true);
        return;
      }
      const frame = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const cfg: ObserverEntryConfig = {
      once,
      isVisible: initiallyVisible,
      onChange: (next) => setVisible(next),
    };
    revealConfigs.set(el, cfg);
    observer.observe(el);

    let frame = 0;
    if (alreadyPassedAbove) {
      setVisible(true);
    } else if (inViewNow) {
      frame = window.requestAnimationFrame(() => setVisible(true));
    } else {
      setVisible(false);
    }

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      revealConfigs.delete(el);
      observer.unobserve(el);
    };
  }, [ready, once]);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: visible && delayMs ? `${delayMs}ms` : '0ms',
      }}
      className={`reveal-base ${DIRECTION_CLASS[direction]} ${
        visible ? 'reveal-visible' : 'reveal-fade-out'
      } ${className}`}
    >
      {children}
    </div>
  );
};
