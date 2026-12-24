import modeStyles from '../../components/dashboard/mode-banner.module.css';
import { Sidebar } from '../../components/dashboard/sidebar';
import { DetailFilters } from '../../components/menu/detail-filters';
import { Text } from '../../components/ui';
import { MenuCreateDialog } from '../../components/menu/menu-create-dialog';
import { MenuFilters } from '../../components/menu/list-filters';
import { LaunchDialog } from '../../components/dashboard/launch-dialog';
import { EntityActions } from '../../components/menu/entity-actions';
import { CategoryForm } from '../../components/menu/category-form';

const category = {
  id: 'category',
  name: 'Sıcak Kahveler',
  description: '',
  is_visible: true,
  sort_order: 0,
  created_at: '2026-10-21T08:00:00Z',
  updated_at: '2026-10-21T08:00:00Z',
};
export function HeaderActionsFixture() {
  if (new URLSearchParams(location.search).has('appearance'))
    return (
      <main className="menu-page experience-appearance-page">
        <header className="menu-page-header">
          <Text as="h1" variant="heading">
            Dil ve görünüm
          </Text>
          <div className="experience-page-actions">
            <LaunchDialog ready publishUpdates />
          </div>
        </header>
      </main>
    );
  const spacing = new URLSearchParams(location.search).has('spacing');
  const content = (
    <>
      <main className="menu-page menus-list-page" data-testid="menus-header">
        <header className="menus-list-heading">
          <div>
            <Text as="h1" variant="heading">
              Menülerim
            </Text>
            <Text variant="description">Menülerinizi yönetin.</Text>
          </div>
          <div className="menus-list-heading-actions">
            <LaunchDialog ready />
            <MenuCreateDialog
              usage={{ kind: 'menus', used: 1, limit: 10, full: false, paid: true }}
            />
          </div>
        </header>
        <MenuFilters filters={{ query: '', status: 'all' }} />
        <div className="menus-table-scroll" data-testid="spacing-table">
          <span className="menus-publication-detail">Varsayılan menü</span>
        </div>
      </main>
      <main className="menu-page detail-page" data-testid="menu-header">
        <header className="menu-page-header">
          <div>
            <Text as="h1" variant="heading">
              Yalıbahçe Menü
            </Text>
            <Text as="p" variant="description">
              Menü bilgilerini ve kategorilerinizi düzenleyin.
            </Text>
          </div>
          <div className="menu-form-actions">
            <EntityActions
              menuDetails
              kind="menu"
              menuId="menu"
              id="menu"
              name="Yalıbahçe Menü"
              updatedAt={category.updated_at}
            />
          </div>
        </header>
        <div className="detail-toolbar">
          <DetailFilters filters={{ query: '', status: 'all' }} path="/menu" label="Kategori" />
          <CategoryForm menuId="menu" />
        </div>
        <div className="detail-table" data-testid="spacing-table">
          Tablo
        </div>
      </main>
      <main className="menu-page detail-page" data-testid="category-header">
        <header className="menu-page-header">
          <div>
            <Text as="h1" variant="heading">
              Sıcak Kahveler
            </Text>
            <Text as="p" variant="description">
              Ürün bilgilerini ve ürün sırasını düzenleyin.
            </Text>
          </div>
          <div className="detail-actions">
            <CategoryForm menuId="menu" category={category} />
            <EntityActions
              kind="category"
              menuId="menu"
              id={category.id}
              name={category.name}
              updatedAt={category.updated_at}
            />
          </div>
        </header>
        <div className="detail-toolbar">
          <DetailFilters filters={{ query: '', status: 'all' }} path="/menu" label="Kategori" />
          <CategoryForm menuId="menu" />
        </div>
        <div className="detail-table" data-testid="spacing-table">
          Tablo
        </div>
      </main>
    </>
  );
  return spacing ? (
    <div className="dashboard-shell">
      <Sidebar />
      <div className="dashboard-main">
        <div className={modeStyles.slot}>
          <div className="dashboard-mode-strip">Yayında</div>
        </div>
        <div className="dashboard-content dashboard-page-layout">{content}</div>
      </div>
    </div>
  ) : (
    content
  );
}
