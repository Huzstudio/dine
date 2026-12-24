import { z } from 'zod';

export const SOCIAL_PLATFORMS = [
  'Instagram',
  'Facebook',
  'LinkedIn',
  'X',
  'Threads',
  'WhatsApp',
  'İnternet adresi',
  'YouTube',
  'TikTok',
  'Telegram',
  'Pinterest',
  'Google Maps',
  'Snapchat',
  'Discord',
  'Diğer',
] as const;
export const socialLinkSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORMS),
  url: z
    .url()
    .max(500)
    .refine((value) => /^https?:\/\//i.test(value), 'Geçerli bir web bağlantısı girin.'),
});
export const socialLinksSchema = z.array(socialLinkSchema).max(20);
export type SocialLink = z.infer<typeof socialLinkSchema>;
