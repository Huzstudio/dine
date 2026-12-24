import { useState } from 'react';
import { Button, ButtonLink, ButtonSurface, type ButtonSize } from '../../components/ui/button';
import { Icon } from '../../components/ui/icon';
const sizes: ButtonSize[] = ['small', 'medium', 'large', 'xlarge'];
export function ButtonFixture() {
  const [submits, setSubmits] = useState(0);
  return (
    <main>
      <h1>Shared button contract</h1>
      {sizes.map((size) => (
        <section key={size} aria-label={size}>
          <h2>{size}</h2>
          <Button data-testid={`${size}-button`} size={size} icon="add">
            Kaydet
          </Button>
          <Button
            data-testid={`${size}-icon`}
            size={size}
            iconOnly
            icon="add"
            aria-label={`${size} add`}
          />
          <ButtonLink data-testid={`${size}-link`} size={size} href="#destination">
            <Icon name="add" size={50} />
            Bağlantı
          </ButtonLink>
          <ButtonSurface data-testid={`${size}-surface`} size={size}>
            Örnek
          </ButtonSurface>
        </section>
      ))}
      <Button data-testid="default-button" icon="add">
        Varsayılan
      </Button>
      <Button data-testid="blue-button" variant="blue" icon="add">
        Mavi
      </Button>
      <Button data-testid="disabled-button" disabled onClick={() => setSubmits((n) => n + 1)}>
        Disabled
      </Button>
      <Button data-testid="loading-button" loading onClick={() => setSubmits((n) => n + 1)}>
        Loading
      </Button>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmits((n) => n + 1);
        }}
      >
        <Button type="submit">Submit</Button>
      </form>
      <output aria-label="Submissions">{submits}</output>
    </main>
  );
}
