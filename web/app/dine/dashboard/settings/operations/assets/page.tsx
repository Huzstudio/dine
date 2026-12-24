import { getTranslations } from '@/lib/i18n/server';
import { z } from 'zod';
import { OperationsPanel } from '@/components/menu/operations/workspace-panel';
import { OperationHeading } from '@/components/menu/operations/heading';
import { requireRestaurant } from '@/lib/restaurants/context';
import { workspaceRequest } from '@/lib/api/http';
import { browserApplicationPath } from '@/lib/domains/navigation';
export const dynamic = 'force-dynamic';
export default async function AssetsPage() {
  const t = await getTranslations();
  const context = await requireRestaurant();
  const [unused, events] = await Promise.all([
    context.api.command('unused_menu_assets', { claim: false }),
    workspaceRequest<{ operation: string; code: string; created_at: string }[]>(
      '/operation-events',
    ).then((data) => ({ data, error: null })),
  ]);
  if (unused.error || events.error) throw new Error(t('Görseller ve işlemler alınamadı.'));
  const files = z
    .array(z.object({ bucket: z.enum(['menu-images', 'restaurant-assets']), path: z.string() }))
    .max(50)
    .parse(unused.data);
  const previews = files.map((file) => ({
    ...file,
    url: browserApplicationPath(
      '/dine/api/menu/assets?key=' + encodeURIComponent('dine/' + file.path),
    ),
  }));
  return (
    <main className="menu-page">
      <OperationHeading
        title={t('Görsel temizliği ve işlem izleme')}
        description={t('Görsel arşivinizi düzenleyin ve son işlemleri takip edin.')}
      />
      <OperationsPanel mode="assets" backups={[]} unused={previews} events={events.data ?? []} />
    </main>
  );
}
