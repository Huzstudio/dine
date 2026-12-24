'use client';

import type { ComponentPropsWithRef } from 'react';

export function SmoothScrollLink({ onClick, ...props }: ComponentPropsWithRef<'a'>) {
  return (
    <a
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          !props.href?.startsWith('#')
        )
          return;
        const target = document.getElementById(props.href.slice(1));
        if (!target) return;
        event.preventDefault();
        history.pushState(null, '', props.href);
        target.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'instant'
            : 'smooth',
          block: 'start',
        });
        target.focus({ preventScroll: true });
      }}
    />
  );
}
