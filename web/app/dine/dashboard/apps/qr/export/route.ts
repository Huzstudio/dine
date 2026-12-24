import sharp from 'sharp';
import { canUseQrDesign } from '@/lib/qr/designs';
import { qrPosterSvg, qrPosterPng, qrPosterPdf } from '@/lib/qr/poster';
import { requireRestaurant } from '@/lib/restaurants/context';
import { ownedQr } from '@/lib/qr/data';
import { qrOptionsSchema } from '@/lib/qr/options';
import { qrPng, qrSvg } from '@/lib/qr/render';
import { qrPdf } from '@/lib/qr/pdf';
import { readPublicImage } from '@/lib/storage/public-media';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const format = query.get('format') ?? 'svg';
  const settings = new URLSearchParams(query);
  settings.delete('format');
  settings.delete('download');
  const options = qrOptionsSchema.safeParse(Object.fromEntries(settings));
  if (!options.success || !['png', 'svg', 'pdf'].includes(format))
    return new Response('QR seçenekleri geçersiz.', { status: 400, headers });
  const context = await requireRestaurant();
  try {
    const { link, active } = await ownedQr(context);
    if (!active) return new Response('Önce menünüzü yayınlayın.', { status: 409, headers });
    if (!canUseQrDesign(options.data.design, active.paid))
      return new Response('Bu QR tasarımı ücretli üyeliğe özeldir.', { status: 403, headers });
    let logo: Buffer | undefined;
    if (options.data.logo === '1') {
      if (!active.business.logo_key)
        return new Response('Restoran logosu bulunamadı.', { status: 422, headers });
      const source = await readPublicImage(active.business.logo_key, active.ownerId, 'logo', 320);
      if (!source) return new Response('Restoran logosu bulunamadı.', { status: 422, headers });
      logo = await sharp(source)
        .resize(160, 160, { fit: 'contain', background: '#ffffff' })
        .png()
        .toBuffer();
    }
    const bytes =
      options.data.design !== 'default'
        ? format === 'pdf'
          ? await qrPosterPdf(link, options.data, active.business.company_name, logo)
          : format === 'png'
            ? await qrPosterPng(link, options.data, logo)
            : Buffer.from(await qrPosterSvg(link, options.data, logo))
        : format === 'pdf'
          ? await qrPdf(link, options.data, active.business.company_name, logo)
          : format === 'png'
            ? await qrPng(link, options.data, logo)
            : Buffer.from(qrSvg(link, options.data, logo));
    const type =
      format === 'pdf' ? 'application/pdf' : format === 'png' ? 'image/png' : 'image/svg+xml';
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...headers,
        'Content-Type': type,
        'Content-Disposition': `${query.get('download') === '1' ? 'attachment' : 'inline'}; filename="huzstudio-menu-qr.${format}"`,
        'Content-Security-Policy': "default-src 'none'; img-src data:; sandbox",
      },
    });
  } catch {
    return new Response('QR dosyası oluşturulamadı. Lütfen tekrar deneyin.', {
      status: 503,
      headers,
    });
  }
}
