import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { uploadAsset } from '@/lib/storage/assets';
import { AssetValidationError } from '@/lib/storage/prepare-asset';
import { readAssetForm, UploadRequestError } from '@/lib/storage/upload-request';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return NextResponse.json({ error: 'İstek reddedildi.' }, { status: 403 });
  const user = await currentUser();
  if (!user?.verified) return NextResponse.json({ error: 'Giriş yapın.' }, { status: 401 });
  try {
    const form = await readAssetForm(request);
    const file = form.get('file');
    const kind = form.get('kind');
    if (!(file instanceof File) || (kind !== 'logo' && kind !== 'cover'))
      return NextResponse.json({ error: 'Geçerli bir görsel seçin.' }, { status: 400 });
    const result = await uploadAsset(file, user.id, kind);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    if (error instanceof UploadRequestError)
      return NextResponse.json({ error: error.message }, { status: error.status });
    // Expected validation failures do not create system-error logs.
    if (!(error instanceof AssetValidationError))
      console.error('Asset upload failed', {
        code: error instanceof Error ? error.name : 'Unknown',
      });
    const validationError = error instanceof AssetValidationError;
    return NextResponse.json(
      { error: validationError ? error.message : 'Görsel yüklenemedi. Lütfen tekrar deneyin.' },
      { status: validationError ? 400 : 503 },
    );
  }
}
