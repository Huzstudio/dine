import { useState } from 'react';
import { Sidebar } from '../../components/dashboard/sidebar';
import { Dropdown } from '../../components/ui/dropdown';
import { Select } from '../../components/ui/select';
import { ProductFlags } from '../../components/menu/product-flags';
import { CategoryPicker } from '../../components/menu/category-picker';
import { Dialog } from '../../components/ui/dialog';
import { Button } from '../../components/ui/button';

export function MobileFixture() {
  const [dialog, setDialog] = useState(false);
  const [choice, setChoice] = useState({
    id: '70a4606d-59b9-443b-a76c-39a0533fc654',
    name: 'Category',
  });
  const options = Array.from({ length: 24 }, (_, index) => ({
    value: String(index),
    label:
      index === 23 ? 'VeryLongUnbrokenCategoryNameThatMustWrapOnSmallScreens' : `Option ${index}`,
  }));
  return (
    <div className="dashboard-shell">
      <Sidebar />
      <main className="dashboard-main" style={{ width: '100%' }}>
        <h1>Mobile layout</h1>
        <Button onClick={() => setDialog(true)}>Open dialog</Button>
        <div data-testid="clipped" style={{ width: '100%', overflow: 'hidden', height: 52 }}>
          <Select aria-label="Clipped select" options={options} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBlock: 24 }}>
          <Dropdown
            label="Left actions"
            items={[
              { id: 'disabled', label: 'Disabled', disabled: true, onSelect() {} },
              {
                id: 'action',
                label: 'VeryLongUnbrokenActionNameThatMustWrapOnSmallScreens',
                onSelect() {},
              },
            ]}
          />
          <Dropdown
            label="Right actions"
            items={options.map((option) => ({
              id: option.value,
              label: option.label,
              onSelect() {},
            }))}
          />
        </div>
        <ProductFlags />
        <CategoryPicker menuId="fixture" value={choice} onChange={setChoice} />
        <div style={{ height: '120vh' }} />
        <Select aria-label="Bottom select" options={options} />
        <Dialog open={dialog} onOpenChange={setDialog} labelledBy="mobile-dialog-title">
          <h2 id="mobile-dialog-title">Mobile dialog</h2>
          <Select aria-label="Dialog select" options={options} />
          <Button onClick={() => setDialog(false)}>Close dialog</Button>
        </Dialog>
      </main>
    </div>
  );
}
