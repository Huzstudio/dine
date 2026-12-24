import 'server-only';
import type { DnsRecord } from './validation';
export async function configureCloudflare(domain: string, records: DnsRecord[], token: string) {
  if (!/^[a-zA-Z0-9_-]{20,256}$/.test(token.trim()))
    throw new Error('Cloudflare DNS API tokenını girin.');
  async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
      method,
      headers: { Authorization: `Bearer ${token.trim()}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    if (!response.ok || !result.success)
      throw new Error(
        'Cloudflare işlemi başarısız. Token için Zone Read ve DNS Edit yetkilerini kontrol edin.',
      );
    return result.result;
  }
  // Look up only ancestor zones of the submitted domain, never all customer zones.
  let zone: { id: string; name: string } | undefined;
  const labels = domain.split('.');
  for (let i = 0; i < labels.length - 1; i++) {
    const zones = await call<{ id: string; name: string }[]>(
      `/zones?name=${encodeURIComponent(labels.slice(i).join('.'))}&status=active`,
    );
    if (zones[0]) {
      zone = zones[0];
      break;
    }
  }
  if (!zone) throw new Error('Bu domaine yetkili Cloudflare bölgesi bulunamadı.');
  const pending: DnsRecord[] = [];
  for (const record of records) {
    if (record.name !== zone.name && !record.name.endsWith(`.${zone.name}`))
      throw new Error('DNS doğrulama kaydı bu bölgeye ait değil. Manuel kurulumu kullanın.');
    const existing = await call<
      { type: string; name: string; content: string; proxied?: boolean }[]
    >(`/zones/${zone.id}/dns_records?name=${encodeURIComponent(record.name)}`);
    const identical = existing.find(
      (r) => r.type === record.type && r.content.replace(/^"|"$/g, '') === record.value,
    );
    if (identical && (record.type === 'TXT' || !identical.proxied)) continue;
    if (record.type !== 'TXT' && existing.some((r) => ['A', 'AAAA', 'CNAME'].includes(r.type)))
      throw new Error(
        'Çakışan DNS kaydı var. Mevcut kaydı kontrol ederek manuel kurulumu kullanın.',
      );
    pending.push(record);
  }
  for (const record of pending)
    await call(`/zones/${zone.id}/dns_records`, 'POST', {
      type: record.type,
      name: record.name,
      content: record.value,
      ttl: 1,
      ...(record.type !== 'TXT' ? { proxied: false } : {}),
    });
}
