import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
export function visitKey(value: string | undefined): Buffer | null {
  if (!value) return null;
  const key = Buffer.from(value, 'base64');
  if (key.length < 32 || key.toString('base64') !== value)
    throw new Error('Visit signing key must be canonical base64 with at least 32 random bytes');
  return key;
}
export function signVisit(key: Buffer, time: string, body: string) {
  return createHmac('sha256', key).update(`menu-visit.write\n${time}\n${body}`).digest('hex');
}
export function visitorCookie(key: Buffer, cookie?: string, now = Date.now()) {
  const parts = cookie?.split('.') ?? [];
  const mac = (id: string, at: string) =>
    createHmac('sha256', key).update(`menu-visitor\n${id}\n${at}`).digest('hex');
  if (
    parts.length === 3 &&
    /^[0-9a-f-]{36}$/.test(parts[0]) &&
    /^\d{13}$/.test(parts[1]) &&
    Number(parts[1]) <= now &&
    Number(parts[1]) > now - 30 * 86400000 &&
    /^[0-9a-f]{64}$/.test(parts[2]) &&
    timingSafeEqual(Buffer.from(parts[2], 'hex'), Buffer.from(mac(parts[0], parts[1]), 'hex'))
  )
    return { id: parts[0], value: cookie!, fresh: false };
  const id = randomUUID(),
    at = String(now);
  return { id, value: `${id}.${at}.${mac(id, at)}`, fresh: true };
}
