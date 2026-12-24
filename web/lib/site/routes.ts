/** Exact public routes. Never allow dashboard, API or nested paths by prefix. */
export const PUBLIC_PAGES = {
  features: {
    title: 'Özellikler',
    description: 'Menü, tasarım, QR ve yayın yönetimi. Restoranınızın dijital deneyimi tek yerde.',
  },
  'how-it-works': {
    title: 'Nasıl çalışır?',
    description: 'Restoran bilgilerinizi ekleyin, menünüzü hazırlayın ve QR kodunuzla paylaşın.',
  },
  pricing: {
    title: 'Planlar ve fiyatlar',
    description: 'Ücretsiz başlayın. İhtiyacınız büyüdüğünde Dine Pro özelliklerini keşfedin.',
  },
  templates: {
    title: 'Menü tasarımları',
    description: 'Kafenizden restoranınıza, markanızın karakterini taşıyan dijital menüler.',
  },
  contact: {
    title: 'İletişim',
    description: 'Ürün, kurulum, üyelik veya güvenlik hakkında Dine ekibine ulaşın.',
  },
  help: {
    title: 'Yardım merkezi',
    description: 'İlk menünüzden günlük güncellemelere, Dine kullanım rehberi.',
  },
  about: {
    title: 'Dine hakkında',
    description: 'Menü yönetimine daha az, misafirlerinize daha çok zaman ayırın.',
  },
  security: {
    title: 'Güvenlik',
    description: 'Hesap, içerik ve yayın güvenliğine yaklaşımımızı keşfedin.',
  },
  privacy: {
    title: 'Gizlilik',
    description: 'Dine verileri nasıl kullanır? Veri kategorileri, tercihler ve başvuru kanalları.',
  },
  terms: {
    title: 'Kullanım koşulları',
    description: 'Hesap, içerik, yayınlama ve hizmet kullanımına ilişkin temel koşullar.',
  },
  refund: {
    title: 'İade ve iptal politikası',
    description:
      'Dine Pro aboneliğinizi iptal etme, cayma hakkı ve Polar üzerinden iade talepleri.',
  },
  cookies: {
    title: 'Çerez tercihleri',
    description: 'Tarayıcı depolamasını ve Dine çerez tercihlerinizi yönetin.',
  },
  accessibility: {
    title: 'Erişilebilirlik',
    description: 'Daha fazla kişi için kullanılabilir bir dijital menü deneyimi.',
  },
} as const;
export type PublicPage = keyof typeof PUBLIC_PAGES;
export function isPublicPage(value: string): value is PublicPage {
  return Object.hasOwn(PUBLIC_PAGES, value);
}
export function isPublicSitePath(path: string): boolean {
  if (path === '/dine' || path === '/dine/') return true;
  const match = /^\/dine\/([^/]+)\/?$/.exec(path);
  return Boolean(match && isPublicPage(match[1]));
}
export const CONTACT_EMAIL = 'info@huzstudio.com';
