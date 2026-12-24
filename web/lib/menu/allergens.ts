// Shared numbering for menu labels. Only explicitly recorded allergens are mapped;
// product names and ingredients are never used to infer allergen declarations.
export const ALLERGENS = [
  {
    code: 1,
    tr: 'Gluten içeren tahıllar',
    en: 'Cereals containing gluten',
    aliases: ['gluten', 'buğday', 'wheat'],
  },
  { code: 2, tr: 'Kabuklular', en: 'Crustaceans', aliases: [] },
  { code: 3, tr: 'Yumurta', en: 'Eggs', aliases: ['egg'] },
  { code: 4, tr: 'Balık', en: 'Fish', aliases: [] },
  { code: 5, tr: 'Yer fıstığı', en: 'Peanuts', aliases: ['peanut'] },
  { code: 6, tr: 'Soya', en: 'Soybeans', aliases: ['soy', 'soya'] },
  {
    code: 7,
    tr: 'Süt (laktoz dahil)',
    en: 'Milk (including lactose)',
    aliases: ['süt', 'milk', 'laktoz', 'lactose'],
  },
  { code: 8, tr: 'Sert kabuklu yemişler', en: 'Nuts', aliases: ['kabuklu yemişler', 'tree nuts'] },
  { code: 9, tr: 'Kereviz', en: 'Celery', aliases: [] },
  { code: 10, tr: 'Hardal', en: 'Mustard', aliases: [] },
  { code: 11, tr: 'Susam', en: 'Sesame', aliases: [] },
  { code: 12, tr: 'Sülfitler', en: 'Sulphites', aliases: ['sulfites', 'sülfit'] },
  { code: 13, tr: 'Acı bakla', en: 'Lupin', aliases: [] },
  { code: 14, tr: 'Yumuşakçalar', en: 'Molluscs', aliases: ['mollusks'] },
] as const;
function normalize(value: string) {
  return value
    .trim()
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll(String.fromCharCode(305), 'i');
}
export function allergenCodes(values: string[]) {
  return ALLERGENS.filter((allergen) =>
    values.some((value) =>
      [String(allergen.code), allergen.tr, allergen.en, ...allergen.aliases].some(
        (label) => normalize(label) === normalize(value),
      ),
    ),
  );
}
