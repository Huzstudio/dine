import { ButtonLink } from '@/components/ui/button';
import { LaunchDialog } from '@/components/dashboard/launch-dialog';
import { membership, freeExperience } from '@/lib/billing/plans';
import { PaidFeature } from '@/components/billing/paid-feature';
import { getTranslations } from '@/lib/i18n/server';
import { notFound } from 'next/navigation';
import { Badge, Text } from '@/components/ui';
import { requireRestaurant } from '@/lib/restaurants/context';
import { ownedMenu } from '@/lib/menu/data';
import { workspaceRequest } from '@/lib/api/http';
import { archiveSchema } from '@/lib/menu/archive';
import { experienceSchema } from '@/lib/menu/experience';
import { ExperienceForm, type ExperienceMode } from '@/components/menu/experience/form';
export async function ExperienceEditorPage({
  params,
  mode = 'settings',
}: {
  params: Promise<{ menuId: string }>;
  mode?: ExperienceMode;
}) {
  const t = await getTranslations();
  const { menuId } = await params,
    context = await requireRestaurant();
  const paid = membership(context.user.app_metadata).paid;
  if (!paid && mode !== 'settings')
    return (
      <PaidFeature title={mode === 'schedule' ? 'Zamanlama ve kampanyalar' : 'İçerik çevirileri'} />
    );
  const menu = await ownedMenu(context, menuId);
  if (!menu) notFound();
  const [{ data, error }, settings] = await Promise.all([
    context.api.command('export_menu_archive', { target_menu: menuId }),
    workspaceRequest<{ experience: unknown }>('/menus/' + menuId).then((data) => ({
      data,
      error: null,
    })),
  ]);
  if (error || settings.error) throw new Error(t('Menü ayarları alınamadı.'));
  const archive = archiveSchema.parse(data);
  const entities = [
    { id: menuId, name: menu.name, description: menu.description, kind: t('Menü') },
    ...archive.categories.flatMap((c) => [
      ...(c.id
        ? [{ id: c.id, name: c.name, description: c.description, kind: t('Kategori') }]
        : []),
      ...c.products.flatMap((p) => [
        ...(p.id
          ? [
              {
                id: p.id,
                name: p.name,
                description: p.description,
                ingredients: p.ingredients,
                allergens: p.allergens,
                kind: t('Ürün'),
              },
            ]
          : []),
        ...p.option_groups.flatMap((g) => [
          ...(g.id ? [{ id: g.id, name: g.name, kind: t('Seçenek grubu') }] : []),
          ...g.options.flatMap((o) =>
            o.id ? [{ id: o.id, name: o.name, kind: t('Seçenek') }] : [],
          ),
        ]),
      ]),
    ]),
  ];
  const products = archive.categories.flatMap((c) =>
    c.products.flatMap((p) =>
      p.id ? [{ id: p.id, name: p.name, price_minor: p.price_minor }] : [],
    ),
  );
  return (
    <main
      className={`menu-page${mode === 'settings' ? ' experience-appearance-page' : mode === 'schedule' ? ' experience-settings-page' : ' experience-translations-page'}`}
    >
      <header className="menu-page-header">
        <div className="experience-page-intro">
          <div className="experience-page-title">
            <Text as="h1" variant="heading">
              {mode === 'translations'
                ? t('İçerik çevirileri')
                : mode === 'schedule'
                  ? t('Zamanlama ve kampanyalar')
                  : t('Dil ve görünüm')}
            </Text>
            <Badge variant="blue">BETA</Badge>
          </div>
          <Text as="p" variant={mode === 'settings' ? 'description' : 'p'}>
            {menu.name} {t('— değişiklikler yayınlayana kadar taslakta kalır.')}
          </Text>
          {mode === 'settings' && (
            <Text as="p" variant="description">
              {t(
                'Bir tasarım seçin. Kendi logonuz, kapak görseliniz ve ürünleriniz kullanılır. Değişiklikler yayınlayana kadar taslakta kalır.',
              )}{' '}
            </Text>
          )}
        </div>
        <div className="experience-page-actions">
          {mode === 'settings' && <LaunchDialog ready publishUpdates />}
          {mode !== 'settings' && (
            <ButtonLink
              navigation="client"
              variant="light"
              href={`/dine/dashboard/menu/${menuId}/experience`}
            >
              {t('Dil ve görünüme dön')}{' '}
            </ButtonLink>
          )}
          {mode !== 'settings' && mode !== 'schedule' && (
            <ButtonLink
              navigation="client"
              variant="light"
              href={`/dine/dashboard/menu/${menuId}/experience/schedule`}
            >
              {t('Zamanlama ve kampanyalar')}{' '}
            </ButtonLink>
          )}
          {mode !== 'settings' && mode !== 'translations' && (
            <ButtonLink
              navigation="client"
              variant="light"
              href={`/dine/dashboard/menu/${menuId}/experience/translations`}
            >
              {t('İçerik çevirileri')}{' '}
            </ButtonLink>
          )}
          <ButtonLink
            navigation="client"
            variant="light"
            href={`/dine/preview/menu/${menuId}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('Önizle')}{' '}
          </ButtonLink>
        </div>
      </header>
      <ExperienceForm
        key={`${mode}-${menu.updated_at}`}
        mode={mode}
        paid={paid}
        menuId={menuId}
        updatedAt={menu.updated_at}
        initial={
          paid
            ? experienceSchema.parse(settings.data.experience)
            : freeExperience(experienceSchema.parse(settings.data.experience))
        }
        entities={entities}
        products={products}
        currency={menu.currency}
      />
    </main>
  );
}
