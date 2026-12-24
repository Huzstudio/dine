import { useState } from 'react';
import { Button } from '../../components/ui/button';
import { useToast } from '../../components/ui/toast-provider';

function Actions({ name }: { name: string }) {
  const notify = useToast();
  return (
    <section aria-label={name}>
      <Button onClick={() => notify('Menü kaydedildi.')}>{name} success</Button>
      <Button onClick={() => notify('İşlem tamamlanamadı. Lütfen tekrar deneyin.', true)}>
        {name} error
      </Button>
    </section>
  );
}

export function ToastFixture() {
  const [expanded, setExpanded] = useState(false);
  const [screen, setScreen] = useState(0);
  return (
    <main className="dashboard-shell">
      <aside className="dashboard-rail" data-expanded={expanded} />
      <div className="dashboard-main">
        <Button onClick={() => setExpanded(!expanded)}>Toggle rail</Button>
        <Button onClick={() => setScreen(screen + 1)}>Change screen</Button>
        <div key={screen}>
          <Actions name="Menu" />
          <Actions name="Operations" />
        </div>
        <output aria-label="Screen">{screen}</output>
      </div>
    </main>
  );
}
