import React, { useEffect, useRef, useState } from 'react';

interface HeroTypewriterProps {
  prefix: string;
  italic: string;
  ready?: boolean;
}

/**
 * Editorial typewriter headline for the top Hero title ("Data rapi, kerja ringan.").
 * - Zero layout shift (reserves exact rendered height with an invisible sizer).
 * - Skips animation if the page loaded/refreshed scrolled below the hero or prefers reduced motion.
 */
export const HeroTypewriter: React.FC<HeroTypewriterProps> = ({
  prefix,
  italic,
  ready = true,
}) => {
  const cleanPrefix = prefix.trim();
  const cleanItalic = italic.trim();
  const hasSeparator = Boolean(cleanPrefix && cleanItalic);
  const fullText = hasSeparator ? `${cleanPrefix} ${cleanItalic}` : cleanPrefix || cleanItalic;

  const shouldSkipTyping = () => {
    if (typeof window === 'undefined') return true;
    if (window.scrollY > 220) return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  };

  const [typedCount, setTypedCount] = useState<number>(() =>
    shouldSkipTyping() ? fullText.length : 0,
  );
  const [cursorVisible, setCursorVisible] = useState<boolean>(() => !shouldSkipTyping());
  const finishedOnceRef = useRef<boolean>(shouldSkipTyping());

  // If API data updates text after typing already finished, keep full text synced
  useEffect(() => {
    if (finishedOnceRef.current) {
      setTypedCount(fullText.length);
      setCursorVisible(false);
    }
  }, [fullText]);

  useEffect(() => {
    if (!ready || finishedOnceRef.current) return;

    if (shouldSkipTyping()) {
      finishedOnceRef.current = true;
      setTypedCount(fullText.length);
      setCursorVisible(false);
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;
    let index = 0;

    setTypedCount(0);
    setCursorVisible(true);

    const step = () => {
      if (cancelled) return;
      index += 1;
      setTypedCount(index);

      if (index >= fullText.length) {
        finishedOnceRef.current = true;
        timerId = window.setTimeout(() => {
          if (!cancelled) setCursorVisible(false);
        }, 1250);
        return;
      }

      const prevChar = fullText[index - 1];
      const nextDelay =
        prevChar === ',' ? 230 : prevChar === '.' ? 180 : prevChar === ' ' ? 45 : 62;
      timerId = window.setTimeout(step, nextDelay);
    };

    timerId = window.setTimeout(step, 140);

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [ready, fullText]);

  const prefixLen = cleanPrefix.length;
  const sepLen = hasSeparator ? 1 : 0;

  const shownPrefix = cleanPrefix.slice(0, Math.min(typedCount, prefixLen));
  const showSpace = hasSeparator && typedCount > prefixLen;
  const shownItalic =
    typedCount > prefixLen + sepLen
      ? cleanItalic.slice(0, typedCount - prefixLen - sepLen)
      : '';

  return (
    <h1
      aria-label={fullText}
      className="relative font-editorial text-4xl font-bold tracking-tight t-text sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1]"
    >
      {/* Invisible sizer prevents vertical/horizontal layout shift while typing */}
      <span className="invisible select-none" aria-hidden="true">
        {cleanPrefix}
        {hasSeparator ? ' ' : ''}
        <span className="italic font-semibold">{cleanItalic}</span>
      </span>

      {/* Live typed overlay */}
      <span className="absolute inset-0" aria-hidden="true">
        {shownPrefix}
        {showSpace ? ' ' : ''}
        {shownItalic ? (
          <span className="italic font-semibold t-accent-text">{shownItalic}</span>
        ) : null}
        {cursorVisible ? <span className="typewriter-cursor" /> : null}
      </span>
    </h1>
  );
};
