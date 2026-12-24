'use client';
import { Button } from '@/components/ui/button';
import { PublicMenuDialog } from './product-detail';
import { ALLERGENS, allergenCodes } from '@/lib/menu/allergens';
import type { CustomerLabels } from '@/lib/menu/customer-experience';
import styles from './bahce-allergen-info.module.css';

export function BahceAllergenCodes({
  values,
  labels,
  onOpen,
}: {
  values: string[];
  labels: CustomerLabels;
  onOpen: () => void;
}) {
  const entries = allergenCodes(values);
  if (!entries.length) return null;
  return (
    <span className={styles.codes}>
      {entries.map((allergen) => (
        <button
          key={allergen.code}
          type="button"
          className={styles.code}
          aria-label={`${labels.allergens}: ${allergen.code} — ${labels.locale.startsWith('tr') ? allergen.tr : allergen.en}`}
          onClick={onOpen}
        >
          {allergen.code}
        </button>
      ))}
    </span>
  );
}
export function BahceAllergenInfo({
  open,
  onOpenChange,
  labels,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  labels: CustomerLabels;
}) {
  const tr = labels.locale.startsWith('tr');
  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        aria-label={tr ? 'Tüketici bilgilendirmesini aç' : 'Open consumer information'}
        onClick={() => onOpenChange(true)}
      >
        <span aria-hidden="true">i</span>
      </button>
      <PublicMenuDialog
        open={open}
        onOpenChange={onOpenChange}
        labelledBy="bahce-allergen-title"
        describedBy="bahce-allergen-description"
      >
        <div className="public-dialog-header">
          <h2 id="bahce-allergen-title">
            {tr ? 'Tüketici bilgilendirmesi' : 'Consumer information'}
          </h2>
          <Button
            variant="light"
            onClick={() => onOpenChange(false)}
            aria-label={tr ? 'Bilgilendirmeyi kapat' : 'Close information'}
          >
            {labels.close}
          </Button>
        </div>
        <p id="bahce-allergen-description">
          {tr
            ? 'Gıda alerjiniz, intoleransınız veya özel bir beslenme tercihiniz varsa sipariş vermeden önce lütfen ekibimize bilgi veriniz. Ürünler aynı mutfakta hazırlandığından çapraz temas riski tamamen ortadan kaldırılamayabilir. İşaret bulunmaması ürünün alerjen içermediği anlamına gelmez.'
            : 'If you have a food allergy, intolerance or special dietary preference, please inform our team before ordering. Products prepared in the same kitchen may be subject to cross-contact. An item without a marker is not necessarily allergen-free.'}
        </p>
        <h3>{tr ? '14 alerjenin numara karşılıkları' : 'Key to the 14 allergens'}</h3>
        <ol className={styles.legend}>
          {ALLERGENS.map((allergen) => (
            <li key={allergen.code}>
              <strong>{allergen.code}</strong>
              <span>{tr ? allergen.tr : allergen.en}</span>
            </li>
          ))}
        </ol>
      </PublicMenuDialog>
    </>
  );
}
