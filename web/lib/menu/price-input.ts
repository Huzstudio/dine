// Localized display stays separate from the canonical comma-decimal form value.
export function numericPrice(value: string, locale = 'tr'): string {
  const localized = locale.startsWith('en') ? value.replace(/,/g, '').replace('.', ',') : value;
  const clean = localized.replace(/[^0-9,]/g, '');
  const [integer, ...fraction] = clean.split(',');
  const digits = integer.replace(/^0+(?=\d)/, '').slice(0, 9);
  return digits + (fraction.length ? ',' + fraction.join('').slice(0, 2) : '');
}
export function displayPrice(value: string, locale = 'tr'): string {
  const [integer, fraction] = value.split(',');
  return (
    integer.replace(/\B(?=(\d{3})+(?!\d))/g, locale.startsWith('en') ? ',' : '.') +
    (fraction !== undefined ? (locale.startsWith('en') ? '.' : ',') + fraction : '')
  );
}
