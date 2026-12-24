import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { dineSession } from '@/lib/auth/cookies';
import { backendOrigin, workspacePath } from '@/lib/api/http';
import { readAssetForm, UploadRequestError } from '@/lib/storage/upload-request';
import { uploadProductImage } from '@/lib/storage/assets';
import { requireRestaurant } from '@/lib/restaurants/context';
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
export async function GET(request: Request) {
  if (!(await currentUser())) return new Response(null, { status: 401, headers });
  const key = new URL(request.url).searchParams.get('key');
  if (!key || key.length > 250) return new Response(null, { status: 400, headers });
  const session = await dineSession();
  const response = await fetch(
    backendOrigin() + (await workspacePath()) + '/assets/content?key=' + encodeURIComponent(key),
    {
      headers: { Authorization: 'Bearer ' + session.accessToken },
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok) return new Response(null, { status: response.status, headers });
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > 5 * 1024 * 1024) return new Response(null, { status: 502, headers });
  return new Response(bytes, { headers: { ...headers, 'Content-Type': 'image/webp' } });
}
export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return NextResponse.json({ error: 'İstek reddedildi.' }, { status: 403, headers });
  try {
    const context = await requireRestaurant();
    const form = await readAssetForm(request);
    const file = form.get('file');
    if (!(file instanceof File))
      return NextResponse.json({ error: 'Geçerli bir görsel seçin.' }, { status: 400, headers });
    return NextResponse.json(await uploadProductImage(file, context), { headers });
  } catch (error) {
    return NextResponse.json(
      { error: 'Görsel yüklenemedi. Lütfen tekrar deneyin.' },
      { status: error instanceof UploadRequestError ? error.status : 503, headers },
    );
  }
}
