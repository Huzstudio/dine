import 'server-only';
import { dineSession } from '@/lib/auth/cookies';
import { configuration } from '@/lib/auth/configuration';
import type { ApiError, ApiResult } from './types';

import { mapKeys, readBounded } from './transport-policy';
export { mapKeys } from './transport-policy';
export function backendOrigin() {
  const local = configuration().local;
  const url = new URL(process.env.DINE_BACKEND_ORIGIN ?? (local ? 'http://127.0.0.1:5305' : ''));
  if (
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    (url.protocol !== 'https:' &&
      !(
        local &&
        ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) &&
        url.protocol === 'http:'
      ))
  )
    throw new Error('Invalid Dine backend origin');
  return url.origin;
}
export async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  if (!path.startsWith('/dine/v1/') || path.includes('..') || path.includes('\\'))
    throw new Error('Invalid Dine API path');
  const session = token === undefined ? await dineSession() : null;
  const accessToken = token ?? session?.accessToken;
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json, application/problem+json');
  if (accessToken) headers.set('Authorization', 'Bearer ' + accessToken);
  const response = await fetch(new URL(path, backendOrigin()), {
    ...init,
    headers,
    cache: 'no-store',
    redirect: 'manual',
    signal: init.signal ?? AbortSignal.timeout(10000),
  });
  const bytes = await readBounded(response.body, 4 * 1024 * 1024);
  let data: unknown = null;
  if (bytes.byteLength) {
    try {
      data = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      throw new Error('Invalid Dine API response');
    }
  }
  if (!response.ok) {
    const problem = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
    const operation = path.endsWith('/session')
      ? 'session'
      : path.endsWith('/workspace')
        ? 'workspace'
        : path.includes('/menus')
          ? 'menus'
          : 'other';
    throw Object.assign(new Error('Dine API request failed'), {
      status: response.status,
      code: typeof problem.code === 'string' ? problem.code : 'service_unavailable',
      traceId: typeof problem.traceId === 'string' ? problem.traceId : undefined,
      authError: response.headers.get('www-authenticate')?.match(/\berror="([a-z_]+)"/i)?.[1],
      operation,
    });
  }
  return mapKeys(data, 'domain') as T;
}
export async function result<T>(work: () => Promise<T>): Promise<ApiResult<T>> {
  try {
    return { data: await work(), error: null };
  } catch (error) {
    const item = error as Partial<ApiError>;
    return {
      data: null,
      error: {
        status: item.status ?? 503,
        code: item.code ?? 'service_unavailable',
        message: 'İşlem tamamlanamadı. Lütfen tekrar deneyin.',
      },
    };
  }
}
export function json(value: unknown): RequestInit {
  return {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mapKeys(value, 'wire')),
  };
}
export async function workspacePath() {
  const session = await dineSession();
  if (!session.organizationId) throw new Error('Select a Dine organization first');
  return '/dine/v1/organizations/' + encodeURIComponent(session.organizationId);
}
export async function workspaceRequest<T>(suffix: string, init: RequestInit = {}) {
  return request<T>((await workspacePath()) + suffix, init);
}
