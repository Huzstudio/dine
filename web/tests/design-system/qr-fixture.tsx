import { QrGallery } from '../../components/qr/qr-gallery';
import { QrEditor } from '../../components/qr/qr-editor';
import { qrDesign } from '../../lib/qr/designs';
export function QrFixture() {
  const query = new URLSearchParams(location.search);
  const selected = location.pathname.split('/').pop();
  return (
    <main className="menu-page qr-workspace-page">
      {query.get('qr') === 'gallery' ? (
        <QrGallery paid={query.get('paid') === '1'} />
      ) : (
        <QrEditor
          key={selected}
          design={qrDesign(selected)}
          link="https://example.test/dine/q/70a4606d-59b9-443b-a76c-39a0533fc654"
          destination="https://example.test/"
          company="TEST RESTAURANT"
          hasLogo={false}
        />
      )}
    </main>
  );
}
