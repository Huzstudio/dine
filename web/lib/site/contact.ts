import { z } from 'zod';

export const CONTACT_TOPICS = [
  'Ürün hakkında',
  'Kurulum ve menü yönetimi',
  'Üyelik ve planlar',
  'Gizlilik başvurusu',
  'Güvenlik bildirimi',
  'Erişilebilirlik geri bildirimi',
] as const;

export const contactSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  business: z.string().trim().max(160),
  topic: z.enum(CONTACT_TOPICS),
  message: z.string().trim().min(10).max(3000),
  captchaToken: z.string().min(1).max(2048),
});
