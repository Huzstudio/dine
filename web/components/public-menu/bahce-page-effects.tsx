'use client';
import { useEffect, useRef, useState } from 'react';
import { useCustomerLabels } from './language-context';

export function BahcePageEffects() {
  const labels = useCustomerLabels();
  const sentinel = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = sentinel.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    const previous = document.documentElement.style.scrollBehavior;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    document.documentElement.style.scrollBehavior = reduced.matches ? 'auto' : 'smooth';
    return () => {
      observer.disconnect();
      document.documentElement.style.scrollBehavior = previous;
    };
  }, []);
  return (
    <>
      <div className="bahce-page-end" ref={sentinel} aria-hidden="true" />
      <button
        type="button"
        className={`bahce-back-to-top ${visible ? 'is-visible' : ''}`}
        aria-label={labels.backToTop}
        title={labels.backToTop}
        onClick={() =>
          window.scrollTo({
            top: 0,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'instant'
              : 'smooth',
          })
        }
      >
        ↑
      </button>
    </>
  );
}
