'use client';

import { useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';

/** Keep an already open QR menu current without resetting search, dialogs or scroll. */
export function LiveMenuRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    function refresh() {
      if (document.visibilityState !== 'visible' || pending || !navigator.onLine) return;
      startTransition(() => router.refresh());
    }
    const timer = window.setInterval(refresh, 5000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [router, pending]);

  return null;
}
