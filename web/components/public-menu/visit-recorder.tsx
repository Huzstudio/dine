'use client';
import { useEffect, useRef } from 'react';
export function MenuVisitRecorder({ menuId }: { menuId: string }) {
  const sent = useRef(false);
  useEffect(() => {
    const record = () => {
      if (sent.current || document.visibilityState !== 'visible') return;
      sent.current = true;
      void fetch('/_visit', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: crypto.randomUUID(), menuId }),
      }).catch(() => {
        /* Analytics must not interrupt the menu. */
      });
    };
    record();
    document.addEventListener('visibilitychange', record);
    return () => document.removeEventListener('visibilitychange', record);
  }, [menuId]);
  return null;
}
