import { AssetsWorkspace } from '../../components/menu/operations/assets-workspace';
import { OperationHeading } from '../../components/menu/operations/heading';
import { LocaleProvider } from '../../components/i18n/provider';
import { useState } from 'react';

export function AssetsFixture() {
  const [confirmed, setConfirmed] = useState(false);
  const populated = location.search.includes('assets=populated');
  return (
    <LocaleProvider locale="tr">
      <main>
        <OperationHeading
          title="Görsel temizliği ve işlem izleme"
          description="Görsel arşivinizi düzenleyin ve son işlemleri takip edin."
        />
        <AssetsWorkspace
          unused={
            populated
              ? [
                  {
                    bucket: 'menu-images',
                    path: 'fixture/unused-menu-image-with-a-long-file-name.webp',
                    url: null,
                  },
                ]
              : []
          }
          events={
            location.search.includes('assets=empty')
              ? []
              : [
                  { operation: 'import', code: '', created_at: '2026-10-15T04:09:32Z' },
                  ...(populated
                    ? [
                        {
                          operation: 'cleanup',
                          code: 'storage_error',
                          created_at: '2026-10-14T04:09:32Z',
                        },
                      ]
                    : []),
                ]
          }
          busy={false}
          onCleanup={() => setConfirmed(true)}
        />
        {confirmed && <p role="status">Cleanup requested in isolated fixture</p>}
      </main>
    </LocaleProvider>
  );
}
