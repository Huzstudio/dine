'use client';
import { useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
const subscribe = () => () => {};
export function FooterAction({ children }: { children: ReactNode }) {
  const target = useSyncExternalStore(
    subscribe,
    () => document.getElementById('dashboard-footer-actions'),
    () => null,
  );
  return target ? createPortal(children, target) : null;
}
