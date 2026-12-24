'use client';

import { useEffect, useRef, type ComponentPropsWithoutRef } from 'react';

/** Keep native details semantics while animating both expansion and collapse. */
export function AnimatedDetails({
  children,
  onClick,
  onToggle,
  ...props
}: ComponentPropsWithoutRef<'details'>) {
  const animation = useRef<Animation | null>(null);
  const targetOpen = useRef<boolean | null>(null);
  useEffect(() => () => animation.current?.cancel(), []);
  return (
    <details
      {...props}
      onToggle={(event) => {
        // Native details groups can close this panel while it is still expanding.
        if (!event.currentTarget.open) {
          animation.current?.cancel();
          animation.current = null;
          targetOpen.current = null;
        }
        onToggle?.(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || !(event.target instanceof Element)) return;
        const root = event.currentTarget;
        const summary = event.target.closest('summary');
        if (!summary || summary.parentElement !== root) return;
        event.preventDefault();
        const next = !(targetOpen.current ?? root.open);
        const start = root.getBoundingClientRect().height;
        animation.current?.cancel();
        targetOpen.current = next;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          root.open = next;
          targetOpen.current = null;
          return;
        }
        root.open = next;
        const end = root.getBoundingClientRect().height;
        root.open = true;
        const motion = root.animate(
          [
            { height: `${start}px`, overflow: 'hidden' },
            { height: `${end}px`, overflow: 'hidden' },
          ],
          {
            duration: 240,
            easing: 'cubic-bezier(0.2, 0, 0, 1)',
          },
        );
        animation.current = motion;
        const finish = () => {
          if (animation.current !== motion) return;
          root.open = next;
          animation.current = null;
          targetOpen.current = null;
        };
        motion.onfinish = finish;
      }}
    >
      {children}
    </details>
  );
}
