'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';

/** Keep a panel in the visible viewport, including inside clipped containers/dialogs.
 * Native popovers preserve DOM/form ownership while rendering in the top layer.
 * Only measured geometry is assigned here; appearance belongs to the CSS owner.
 */
export function useFloatingPanel({
  open,
  trigger,
  side = 'bottom',
  align = 'start',
  matchWidth = false,
}: {
  open: boolean;
  trigger: RefObject<HTMLElement | null>;
  side?: 'top' | 'bottom';
  align?: 'start' | 'end';
  matchWidth?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const anchor = trigger.current;
    const surface = panel.current;
    if (!open || !anchor || !surface) return;
    surface.showPopover();
    const viewport = window.visualViewport;
    function place() {
      if (!anchor || !surface) return;
      const gutter = 16;
      const gap = 6;
      const left = (viewport?.offsetLeft ?? 0) + gutter;
      const top = (viewport?.offsetTop ?? 0) + gutter;
      const right = left + (viewport?.width ?? document.documentElement.clientWidth) - gutter * 2;
      const bottom = top + (viewport?.height ?? window.innerHeight) - gutter * 2;
      const box = anchor.getBoundingClientRect();
      surface.style.maxWidth = `${Math.max(0, right - left)}px`;
      if (matchWidth) surface.style.minWidth = `${Math.min(box.width, right - left)}px`;
      surface.style.maxHeight = '';
      const limit = Number.parseFloat(getComputedStyle(surface).maxHeight);
      const height = Math.min(surface.scrollHeight + 2, Number.isFinite(limit) ? limit : Infinity);
      const below = Math.max(0, bottom - box.bottom - gap);
      const above = Math.max(0, box.top - top - gap);
      const preferred = side === 'top' ? above : below;
      const opposite = side === 'top' ? below : above;
      const actualSide =
        preferred < height && opposite > preferred ? (side === 'top' ? 'bottom' : 'top') : side;
      const available = actualSide === 'top' ? above : below;
      surface.style.maxHeight = `${Math.min(height, available)}px`;
      surface.style.left = `${Math.max(
        left,
        Math.min(
          align === 'end' ? box.right - surface.offsetWidth : box.left,
          right - surface.offsetWidth,
        ),
      )}px`;
      surface.style.top = `${Math.max(
        top,
        Math.min(
          actualSide === 'top' ? box.top - gap - surface.offsetHeight : box.bottom + gap,
          bottom - surface.offsetHeight,
        ),
      )}px`;
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(anchor);
    observer.observe(surface);
    const scroll = (event: Event) => {
      // Scrolling the option list must not reposition/reset that list.
      if (event.target instanceof Node && surface.contains(event.target)) return;
      place();
    };
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', place);
    viewport?.addEventListener('resize', place);
    viewport?.addEventListener('scroll', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', place);
      viewport?.removeEventListener('resize', place);
      viewport?.removeEventListener('scroll', place);
      if (surface.matches(':popover-open')) surface.hidePopover();
    };
  }, [open, trigger, side, align, matchWidth]);
  return panel;
}
