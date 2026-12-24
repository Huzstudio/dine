import 'server-only';
import { request } from '@/lib/api/http';
import type { User } from '@/lib/api/types';
export async function readDineSession(token: string) {
  return request<{ user: User; organizations: { id: string; name: string; role: string }[] }>(
    '/dine/v1/session',
    {},
    token,
  );
}
export async function verifyAccessToken(token: string, subject: string) {
  try {
    const value = await readDineSession(token);
    return value.user.id === subject && value.user.verified === true;
  } catch (error) {
    if ((error as { status?: number }).status === 401) return false;
    throw error;
  }
}
