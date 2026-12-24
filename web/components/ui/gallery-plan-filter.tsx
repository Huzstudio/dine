import { Button } from './button';
import styles from './gallery-plan-filter.module.css';

export type GalleryPlanFilterValue = 'all' | 'paid' | 'free';
export function GalleryPlanFilter({
  value,
  onChange,
  counts,
  label,
}: {
  value: GalleryPlanFilterValue;
  onChange: (value: GalleryPlanFilterValue) => void;
  counts: Record<GalleryPlanFilterValue, number>;
  label: string;
}) {
  return (
    <div className={styles.filters} data-ui-button-size="medium" role="group" aria-label={label}>
      {(
        [
          ['all', 'All'],
          ['paid', 'Premium'],
          ['free', 'Free'],
        ] as const
      ).map(([id, title]) => (
        <Button
          key={id}
          variant={value === id ? 'primary' : 'light'}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {title} · {counts[id]}
        </Button>
      ))}
    </div>
  );
}
