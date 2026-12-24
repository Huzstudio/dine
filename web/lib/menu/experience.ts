import { z } from 'zod';
import { MENU_TEMPLATE_IDS } from './templates.ts';
import { priceMinorSchema, idSchema } from './validation.ts';
export const MAX_EXPERIENCE_BYTES = 512 * 1024;
export const LANGUAGES = [
  { value: 'tr', label: 'Türkçe' },
  { value: 'en', label: 'English' },
  { value: 'de', label: 'Deutsch' },
  { value: 'ar', label: 'العربية' },
] as const;
export const languageSchema = z.enum(['tr', 'en', 'de', 'ar']);
export const bahceAppearanceSchema = z.strictObject({
  accent_primary: z
    .string()
    .regex(/^#[a-fA-F0-9]{6}$/)
    .default('#fefe02'),
  accent_secondary: z
    .string()
    .regex(/^#[a-fA-F0-9]{6}$/)
    .default('#ff00a8')
    // Retired default; normalize saved menus and the editor to the supplied reference.
    .transform((color) => (color.toLowerCase() === '#00f5ff' ? '#ff00a8' : color)),
  show_cover: z.boolean().default(true),
  show_logo: z.boolean().default(true),
  show_name: z.boolean().default(true),
  show_title: z.boolean().default(true),
  show_description: z.boolean().default(false),
  show_product_details: z.boolean().default(true),
});
const translatedText = z.strictObject({
  name: z.string().trim().max(160).optional(),
  description: z.string().max(2048).optional(),
  ingredients: z.string().max(2048).optional(),
  allergens: z.array(z.string().max(80)).max(30).optional(),
});
const translations = z.partialRecord(languageSchema, z.record(idSchema, translatedText));
export const timeWindowSchema = z
  .strictObject({
    day: z.number().int().min(0).max(6),
    start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  })
  .refine((v) => v.start !== v.end, { message: 'Başlangıç ve bitiş aynı olamaz.' });
export const campaignSchema = z
  .strictObject({
    product_id: idSchema,
    label: z.string().trim().min(1).max(80),
    price_minor: priceMinorSchema,
    starts_at: z.iso.datetime({ offset: true }),
    ends_at: z.iso.datetime({ offset: true }),
  })
  .refine((v) => Date.parse(v.starts_at) < Date.parse(v.ends_at), {
    message: 'Kampanya bitişi başlangıçtan sonra olmalı.',
  });
export const experienceSchema = z
  .strictObject({
    default_language: languageSchema.default('tr'),
    languages: z.array(languageSchema).min(1).max(4).default(['tr']),
    brand_color: z
      .string()
      .regex(/^#[a-fA-F0-9]{6}$/)
      .default('#17653e'),
    template: z.enum(MENU_TEMPLATE_IDS).default('classic'),
    template_images: z.boolean().default(true),
    bahce: bahceAppearanceSchema.default(() => bahceAppearanceSchema.parse({})),
    theme: z.enum(['light', 'dark']).default('light'),
    layout: z.enum(['cards', 'list']).default('cards'),
    timezone: z
      .string()
      .max(64)
      .refine(
        (value) => {
          try {
            new Intl.DateTimeFormat('en', { timeZone: value });
            return true;
          } catch {
            return false;
          }
        },
        { message: 'Geçerli saat dilimi seçin.' },
      )
      .default('Europe/Istanbul'),
    windows: z.array(timeWindowSchema).max(28).default([]),
    campaigns: z.array(campaignSchema).max(100).default([]),
    translations: translations.default({}),
  })
  .superRefine((v, c) => {
    if (new TextEncoder().encode(JSON.stringify(v)).length > MAX_EXPERIENCE_BYTES)
      c.addIssue({
        code: 'custom',
        message: 'Dil ve görünüm ayarları toplam en fazla 512 KB olabilir.',
      });
    if (
      new Set(v.languages).size !== v.languages.length ||
      !v.languages.includes(v.default_language)
    )
      c.addIssue({ code: 'custom', message: 'Varsayılan dil desteklenen diller arasında olmalı.' });
    if (Object.values(v.translations).some((items) => Object.keys(items).length > 2000))
      c.addIssue({ code: 'custom', message: 'Dil başına en fazla 2.000 çeviri.' });
    const campaigns = new Set<string>();
    for (const item of v.campaigns) {
      if (campaigns.has(item.product_id))
        c.addIssue({ code: 'custom', message: 'Bir ürün için tek kampanya tanımlayın.' });
      campaigns.add(item.product_id);
    }
  });
export type MenuExperience = z.infer<typeof experienceSchema>;
export const DEFAULT_EXPERIENCE = experienceSchema.parse({});
export function menuIsScheduled(experience: MenuExperience, now = new Date()): boolean {
  if (!experience.windows.length) return true;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: experience.timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(value('weekday'));
  const time = `${value('hour')}:${value('minute')}`;
  return experience.windows.some((w) =>
    w.start < w.end
      ? w.day === day && time >= w.start && time < w.end
      : (w.day === day && time >= w.start) || ((w.day + 1) % 7 === day && time < w.end),
  );
}
export function translated<
  T extends {
    id: string;
    name: string;
    description?: string;
    ingredients?: string;
    allergens?: string[];
  },
>(node: T, experience: MenuExperience, language: string): T {
  const fallback = experience.translations[experience.default_language]?.[node.id];
  const preferred =
    experience.translations[
      languageSchema.safeParse(language).success
        ? languageSchema.parse(language)
        : experience.default_language
    ]?.[node.id];
  const usable = (values: typeof fallback) =>
    Object.fromEntries(
      Object.entries(values ?? {}).filter(([, value]) =>
        Array.isArray(value)
          ? value.length > 0
          : typeof value === 'string' && value.trim().length > 0,
      ),
    );
  const fields = { ...usable(fallback), ...usable(preferred) };
  return {
    ...node,
    ...Object.fromEntries(
      Object.entries(fields).filter(([key, value]) =>
        key === 'allergens'
          ? Array.isArray(value) && value.length > 0
          : typeof value === 'string' && value.trim().length > 0,
      ),
    ),
  };
}
export function campaignPrice(
  id: string,
  base: number,
  experience: MenuExperience,
  now = new Date(),
) {
  const campaign = experience.campaigns.find(
    (c) =>
      c.product_id === id &&
      now.getTime() >= Date.parse(c.starts_at) &&
      now.getTime() < Date.parse(c.ends_at),
  );
  return campaign
    ? { price: campaign.price_minor, label: campaign.label, original: base }
    : { price: base, label: '', original: base };
}
export function brandForeground(hex: string) {
  const rgb = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.179 ? '#000000' : '#ffffff';
}
