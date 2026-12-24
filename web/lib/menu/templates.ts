// Template identity is separate from the administration Design System.
export const MENU_TEMPLATES = [
  {
    id: 'classic',
    name: 'Klasik',
    tier: 'free',
    description: 'Arama, kategori sekmeleri ve kart veya liste görünümü.',
  },
  {
    id: 'market',
    name: 'Vitrin',
    tier: 'free',
    description: 'Görsel kapak ve geniş ürün kartları.',
  },
  {
    id: 'brunch',
    name: 'Brunch',
    tier: 'free',
    description: 'Ortalanmış başlıklar ve sade tipografik liste.',
  },
  {
    id: 'pastel',
    name: 'Pastel',
    tier: 'free',
    description: 'Yumuşak kategori renkleriyle okunaklı liste.',
  },
  {
    id: 'columns',
    name: 'Sütun',
    tier: 'free',
    description: 'Geniş ekranda iki sütunlu ürün düzeni.',
  },
  {
    id: 'ledger',
    name: 'Çizgi',
    tier: 'free',
    description: 'İnce çizgilerle ayrılan kompakt kafe menüsü.',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    tier: 'paid',
    description: 'Krem zemin, aralıklı başlıklar ve ince ayırıcılar.',
  },
  {
    id: 'bistro',
    name: 'Bistro',
    tier: 'paid',
    description: 'Kahverengi ve krem bloklar, kesik çizgili başlıklar.',
  },
  {
    id: 'garden',
    name: 'Garden',
    tier: 'paid',
    description: 'Tam ekran karşılama ve güçlü renkli kategori başlıkları.',
  },
  {
    id: 'bahce',
    name: 'Bahçe',
    tier: 'legacy',
    description: 'Dar kâğıt düzeni, sarı ve pembe başlıklarla kafe menüsü.',
  },
] as const;
export type MenuTemplate = (typeof MENU_TEMPLATES)[number]['id'];
export const MENU_TEMPLATE_IDS = MENU_TEMPLATES.map((item) => item.id) as [
  MenuTemplate,
  ...MenuTemplate[],
];
export function isPremiumTemplate(template: string): boolean {
  return MENU_TEMPLATES.some((item) => item.id === template && item.tier === 'paid');
}
export function isCatalogTemplate(template: string): boolean {
  return template !== 'classic' && template !== 'bahce';
}
