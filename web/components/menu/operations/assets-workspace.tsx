'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import { useTranslations } from '@/components/i18n/provider';
import { Badge, Button, Icon, Text } from '@/components/ui';
import type { IconName } from '@/components/ui/icon';
import styles from './assets-workspace.module.css';

type Asset = { bucket: string; path: string; url: string | null };
type Operation = { operation: string; code: string; created_at: string };
const operationIcons: Record<string, IconName> = {
  import: 'Arrows-chevron_Arrow-Down_Outlined',
  export: 'Arrows-chevron_Arrow-up_Outlined',
  backup: 'Folder_Folder-secure_Outlined',
  restore: 'rotate',
  cleanup: 'trash',
  preview: 'Interface_essential_Image_Outlined',
};

export function AssetsWorkspace({
  unused,
  events,
  busy,
  onCleanup,
  children,
}: {
  unused: Asset[];
  events: Operation[];
  busy: boolean;
  onCleanup: () => void;
  children?: ReactNode;
}) {
  const t = useTranslations();
  const clear = unused.length === 0;
  const operationNames: Record<string, string> = {
    import: t('İçe aktarma'),
    export: t('Dışa aktarma'),
    backup: t('Yedekleme'),
    restore: t('Geri yükleme'),
    cleanup: t('Görsel temizliği'),
    preview: t('İçe aktarma önizlemesi'),
    error: t('İşlem hatası'),
  };
  return (
    <div className={styles.workspace}>
      <dl className={styles.summary} aria-label={t('Arşiv özeti')}>
        <div>
          <dt>
            <Icon name="Interface_essential_Image_Outlined" size={18} />
            {t('Temizlenebilir görsel')}
          </dt>
          <dd>
            {unused.length.toLocaleString(t.locale)}
            <span>{t('dosya')}</span>
          </dd>
        </div>
        <div>
          <dt>
            <Icon name="Interface_essential_Clock_Outlined" size={18} />
            {t('Saklama eşiği')}
          </dt>
          <dd>
            7<span>{t('gün')}</span>
          </dd>
        </div>
        <div>
          <dt>
            <Icon name="Folder_Folder-secure_Outlined" size={18} />
            {t('Kullanılan görseller')}
          </dt>
          <dd className={styles.protected}>
            <Icon name="check" size={22} />
            {t('Korunuyor')}
          </dd>
        </div>
      </dl>

      <div className={styles.columns}>
        <section className={styles.archive} aria-labelledby="asset-archive-title">
          <header className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>
              <span className={styles.sectionIcon}>
                <Icon name="Folder_Folder-Content_Outlined" size={21} />
              </span>
              <div>
                <Text as="h2" variant="h6" tone="bold" id="asset-archive-title">
                  {t('Görsel arşivi')}
                </Text>
                <p>{t('Daha düzenli bir arşiv, daha ferah bir çalışma alanı.')}</p>
              </div>
            </div>
            <span className={styles.count}>
              {unused.length} {t('dosya')}
            </span>
          </header>

          {clear ? (
            <div className={styles.empty}>
              <div className={styles.illustration} aria-hidden="true">
                <div className={styles.orbit} />
                <div className={styles.imageBack}>
                  <Icon name="Interface_essential_Image_Outlined" size={40} />
                </div>
                <div className={styles.imageFront}>
                  <Icon name="Interface_essential_Image_Outlined" size={48} />
                </div>
                <span className={styles.checkmark}>
                  <Icon name="check" size={22} />
                </span>
              </div>
              <span className={styles.eyebrow}>{t('HER ŞEY YERLİ YERİNDE')}</span>
              <Text as="h3" variant="h5" tone="bold">
                {t('Arşiviniz tertemiz.')}
              </Text>
              <p>{t('Temizlenecek görsel yok. Arşiviniz düzenli.')}</p>
              <span className={styles.emptyDetail}>
                {t('Kullanılmayan görseller burada listelenir.')}
              </span>
            </div>
          ) : (
            <div className={styles.fileArea}>
              <p className={styles.fileIntro}>
                {t('Yedi günden eski, kullanılmayan görseller · İlk 50 dosya')}
              </p>
              <ul className={`asset-files ${styles.files}`}>
                {unused.map((file) => (
                  <li key={`${file.bucket}/${file.path}`}>
                    <div className={`asset-preview ${styles.preview}`}>
                      {file.url ? (
                        <Image src={file.url} alt="" width={64} height={56} unoptimized />
                      ) : (
                        <Icon name="Interface_essential_Image_Outlined" size={24} />
                      )}
                    </div>
                    <div className={styles.fileInfo}>
                      <strong title={file.path}>{file.path.split('/').at(-1)}</strong>
                      <span>
                        {file.bucket === 'menu-images' ? t('Menü görseli') : t('İşletme görseli')}
                      </span>
                    </div>
                    <Badge>{t('Kullanılmıyor')}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={styles.cleanupBar}>
            <div>
              <strong>{t('Arşive biraz yer açın')}</strong>
              <p>{t('Yalnızca 7 günden eski, kullanılmayan dosyalar temizlenir.')}</p>
            </div>
            <Button
              variant={clear ? 'light' : 'danger'}
              size="large"
              icon="trash"
              disabled={clear || busy}
              onClick={onCleanup}
            >
              {t('Kullanılmayan görselleri temizle')}
            </Button>
          </div>
          {children}
          <div className={styles.safety}>
            <Icon name="Folder_Folder-secure_Outlined" size={18} />
            <p>{t('Taslak, yayın ve yedeklerde kullanılan görseller korunur.')}</p>
          </div>
        </section>

        <section className={styles.activity} aria-labelledby="asset-activity-title">
          <header className={styles.activityHeader}>
            <div className={styles.sectionTitle}>
              <span className={styles.sectionIcon}>
                <Icon name="Interface_essential_Clock_Outlined" size={21} />
              </span>
              <Text as="h2" variant="h6" tone="bold" id="asset-activity-title">
                {t('İşlem izleme')}
              </Text>
            </div>
            <span className={styles.activityLimit}>{t('Son 20 işlem')}</span>
          </header>
          <p className={styles.activityDescription}>
            {t('Arşivinizdeki son hareketler, tek bir yerde.')}
          </p>
          {events.length ? (
            <ol className={styles.events}>
              {events.map((event, index) => (
                <li key={`${event.created_at}-${index}`}>
                  <span className={styles.eventIcon} data-error={Boolean(event.code)}>
                    <Icon
                      name={
                        event.code
                          ? 'close'
                          : (operationIcons[event.operation] ??
                            'Interface_essential_Clock_Outlined')
                      }
                      size={18}
                    />
                  </span>
                  <div className={styles.eventContent}>
                    <strong>{operationNames[event.operation] ?? event.operation}</strong>
                    <span className={styles.eventStatus} data-error={Boolean(event.code)}>
                      <i aria-hidden="true" />
                      {event.code || t('İşlem kaydedildi')}
                    </span>
                    <time dateTime={event.created_at}>
                      {new Date(event.created_at).toLocaleString(t.locale, {
                        timeZone: 'Europe/Istanbul',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </time>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className={styles.noEvents}>
              <Icon name="Interface_essential_Clock_Outlined" size={32} />
              <strong>{t('Henüz işlem kaydı yok.')}</strong>
              <p>{t('Yeni işlemleriniz burada görünecek.')}</p>
            </div>
          )}
          <div className={styles.activityFooter}>
            <span aria-hidden="true" />
            {t('En yeni işlem en üstte gösterilir.')}
          </div>
        </section>
      </div>
    </div>
  );
}
