import 'server-only';
import styles from './announcement-strip.module.css';
import { backendOrigin } from '@/lib/api/http';

type Announcement = { id: string; severity: 'info' | 'warning' | 'critical'; message: string };

/**
 * Platform maintenance notices published from the central administration. Read server-side from the
 * public, cacheable platform endpoint; any failure renders nothing so the dashboard never blocks on it.
 */
async function active(): Promise<Announcement[]> {
  try {
    const origin = new URL(process.env.PLATFORM_PUBLIC_ORIGIN || backendOrigin());
    if (
      origin.protocol !== 'https:' &&
      !['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)
    )
      return [];
    const response = await fetch(new URL('/announcements/v1/active?product=dine', origin), {
      next: { revalidate: 60 },
      redirect: 'manual',
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return [];
    const body = (await response.json()) as { items?: unknown };
    if (!Array.isArray(body.items)) return [];
    return body.items
      .filter(
        (item): item is Announcement =>
          !!item &&
          typeof item === 'object' &&
          typeof (item as Announcement).id === 'string' &&
          typeof (item as Announcement).message === 'string' &&
          ['info', 'warning', 'critical'].includes((item as Announcement).severity),
      )
      .slice(0, 3);
  } catch {
    return [];
  }
}

export async function AnnouncementStrip() {
  const items = await active();
  if (items.length === 0) return null;
  return (
    <div className={styles.stack} role="status" aria-live="polite">
      {items.map((item) => (
        <p key={item.id} className={`${styles.item} ${styles[item.severity]}`}>
          {item.message}
        </p>
      ))}
    </div>
  );
}
