import styles from './home-cards.module.css';
import { componentClasses } from '@/components/ui/component-classes';
import { ButtonSurface, ButtonLabel } from '@/components/ui/button';
import { getTranslations } from '@/lib/i18n/server';
import Image from 'next/image';
import Link from '@/components/navigation/link';
import { Icon, Text } from '@/components/ui';
const cards = [
  {
    background: 'location-card.webp',
    marker: true,
    icon: 'Comercial_Shop_Filled',
    href: '/dine/dashboard/menu?create=1',
    text: 'Kategoriler ve ürünlerle ilk menünüzü hazırlayın.',
    label: 'Menü oluştur',
  },
  {
    background: 'store-card.webp',
    marker: false,
    icon: 'Comercial_Shop_Filled',
    href: '/dine/dashboard/menu',
    text: 'Menülerinizi düzenleyin, önizleyin ve yayınlayın.',
    label: 'Menülerim',
  },
  {
    background: 'import-card.webp',
    marker: false,
    icon: 'Interface_essential_Download_Filled',
    href: '/dine/dashboard/apps/qr',
    text: 'Yayındaki menünüz için kalıcı QR kodunuzu indirin.',
    label: 'QR kod',
  },
] as const;
export async function HomeCards() {
  const t = await getTranslations();
  return (
    <section
      className={componentClasses(styles, 'dashboard-home-cards')}
      aria-label={t('Hızlı işlemler')}
    >
      {cards.map((card) => (
        <Link
          href={card.href}
          className={componentClasses(styles, 'dashboard-home-card')}
          key={card.background}
        >
          <Image
            src={`/images/dashboard/${card.background}`}
            alt=""
            fill
            sizes="(max-width: 700px) 100vw, 33vw"
            className={componentClasses(styles, 'dashboard-home-card-background')}
          />
          <div className={componentClasses(styles, 'dashboard-home-card-art')} aria-hidden="true">
            {card.marker ? (
              <Image src="/images/dashboard/location-marker.webp" alt="" width={96} height={120} />
            ) : (
              <Icon name={card.icon} size={72} />
            )}
          </div>
          <div className={componentClasses(styles, 'dashboard-home-card-body')}>
            <Text as="p">{t(card.text)}</Text>
            <ButtonSurface
              variant="light"
              className={componentClasses(styles, 'dashboard-home-card-action')}
            >
              <ButtonLabel>{t(card.label)}</ButtonLabel>
            </ButtonSurface>
          </div>
        </Link>
      ))}
    </section>
  );
}
