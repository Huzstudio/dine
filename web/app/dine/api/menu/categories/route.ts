import { NextResponse } from 'next/server';
import { requireRestaurant } from '@/lib/restaurants/context';
import { categoryPage, ownedMenu } from '@/lib/menu/data';
import { pageNumber } from '@/lib/menu/management';
import { idSchema } from '@/lib/menu/validation';
export async function GET(request: Request) {
  const context = await requireRestaurant();
  const url = new URL(request.url);
  const menuId = url.searchParams.get('menu_id');
  if (!idSchema.safeParse(menuId).success || !menuId)
    return NextResponse.json({ error: 'Geçersiz menü.' }, { status: 400 });
  if (!(await ownedMenu(context, menuId)))
    return NextResponse.json({ error: 'Menü bulunamadı.' }, { status: 404 });
  try {
    return NextResponse.json(
      await categoryPage(context, menuId, pageNumber(url.searchParams.get('page') ?? undefined)),
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return NextResponse.json({ error: 'Kategoriler alınamadı. Tekrar deneyin.' }, { status: 503 });
  }
}
