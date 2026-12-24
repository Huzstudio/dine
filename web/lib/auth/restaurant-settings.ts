import { z } from 'zod';
export const WEEKDAYS = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
] as const;
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
export const dayHoursSchema = z
  .strictObject({
    day: z.number().int().min(0).max(6),
    closed: z.boolean(),
    all_day: z.boolean().default(false),
    opens: time.or(z.literal('')),
    closes: time.or(z.literal('')),
  })
  .refine(
    (day) =>
      day.closed ||
      day.all_day ||
      (time.safeParse(day.opens).success &&
        time.safeParse(day.closes).success &&
        day.opens !== day.closes),
    'Açılış ve kapanış aynı olamaz; 24 saat seçeneğini kullanın.',
  );
export const openingHoursSchema = z
  .array(dayHoursSchema)
  .max(7)
  .refine(
    (days) => !days.length || (days.length === 7 && new Set(days.map((day) => day.day)).size === 7),
    'Her günü bir kez tanımlayın.',
  );
export const closureSchema = z.strictObject({
  date: z
    .string()
    .regex(/^20\d{2}-\d{2}-\d{2}$/)
    .refine((value) => {
      const parsed = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    }),
  reason: z.string().trim().max(120).default(''),
});
export const closuresSchema = z
  .array(closureSchema)
  .max(50)
  .refine(
    (days) => new Set(days.map((day) => day.date)).size === days.length,
    'Kapanış tarihleri tekrarlanamaz.',
  );
export const contactPhoneSchema = z
  .string()
  .trim()
  .max(30)
  .refine(
    (value) =>
      !value ||
      (/^\+?[\d ()-]+$/.test(value) && /^\+?\d{7,15}$/.test(value.replace(/[ ()-]/g, ''))),
    'Geçerli telefon numarası girin.',
  )
  .default('');
export const contactEmailSchema = z
  .string()
  .trim()
  .max(254)
  .refine((value) => !value || z.email().safeParse(value).success)
  .default('');
export const mapUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return (
        url.protocol === 'https:' &&
        !url.username &&
        !url.password &&
        (url.hostname === 'maps.app.goo.gl' ||
          url.hostname === 'maps.google.com' ||
          (['google.com', 'www.google.com'].includes(url.hostname) &&
            url.pathname.startsWith('/maps')))
      );
    } catch {
      return false;
    }
  }, 'HTTPS Google Maps konum bağlantısı girin.')
  .default('');
export const profileSchema = z.strictObject({
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(80),
});
export function phoneHref(phone: string) {
  return `tel:${phone.replace(/[ ()-]/g, '')}`;
}
export function hoursLabel(day: z.infer<typeof dayHoursSchema>) {
  return day.closed
    ? 'Kapalı'
    : day.all_day
      ? '24 saat açık'
      : `${day.opens}–${day.closes}${day.closes < day.opens ? ' (ertesi gün)' : ''}`;
}
