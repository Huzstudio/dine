import { recordMenuError } from '@/lib/menu/mutation-result';
import { requireRestaurant } from '@/lib/restaurants/context';
import { idSchema } from '@/lib/menu/validation';
import { archiveSchema } from '@/lib/menu/archive';
import { archiveRows, csvExport, TRANSFER_COLUMNS } from '@/lib/menu/csv';
import { writeXlsx } from '@/lib/menu/xlsx';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const context = await requireRestaurant();
  const { api } = context;
  const url = new URL(request.url);
  const type = url.searchParams.get('format') ?? 'json';
  const id = idSchema.safeParse(url.searchParams.get('menu_id'));
  if (!['csv', 'xlsx', 'json'].includes(type)) return new Response(null, { status: 400 });
  if (type === 'json' && url.searchParams.has('template'))
    return new Response(null, { status: 400 });
  const headers = {
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': `attachment; filename="menu.${type}"`,
  };
  try {
    let rows: string[][] = [[...TRANSFER_COLUMNS]];
    let json = '';
    if (!url.searchParams.has('template')) {
      if (!id.success) return new Response(null, { status: 400 });
      const result = await api.command('export_menu_archive', { target_menu: id.data });
      if (result.error) return new Response(null, { status: 404 });
      const archive = archiveSchema.parse(result.data);
      rows = archiveRows(archive);
      json = JSON.stringify(archive, null, 2);
    }
    return new Response(
      type === 'xlsx' ? new Uint8Array(writeXlsx(rows)) : type === 'csv' ? csvExport(rows) : json,
      {
        headers: {
          ...headers,
          'Content-Type':
            type === 'xlsx'
              ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
              : type === 'csv'
                ? 'text/csv; charset=utf-8'
                : 'application/json; charset=utf-8',
        },
      },
    );
  } catch {
    await recordMenuError(context);
    return new Response('Dışa aktarma tamamlanamadı.', { status: 503, headers });
  }
}
