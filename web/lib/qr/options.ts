import { z } from 'zod';
import { designCopy, type QrDesign, QR_DESIGN_IDS } from './designs.ts';

export const QR_COLORS = [
  '#111827',
  '#173b2f',
  '#172f5a',
  '#143b83',
  '#42206a',
  '#641e35',
  '#51352b',
  '#374151',
] as const;
export const QR_BACKGROUNDS = [
  '#ffffff',
  '#fff8e7',
  '#eaf7ef',
  '#eaf2ff',
  '#fff0f3',
  '#edf0f2',
  '#e4e2de',
  '#ffd000',
  '#f8f9fd',
] as const;
export const QR_LOGO_SIZES = ['10', '12', '14', '16', '18', '20'] as const;
export const qrOptionsSchema = z.strictObject({
  module_style: z.enum(['square', 'dots', 'dashes', 'rounded']).default('square'),
  corner_style: z.enum(['square', 'rounded']).default('square'),
  corner_color: z.union([z.literal('same'), z.enum(QR_COLORS)]).default('same'),
  design: z.enum(QR_DESIGN_IDS).default('default'),
  heading: z.string().max(64).default(''),
  description: z.string().max(320).default(''),
  brand: z.string().max(100).default(''),
  footer: z.string().max(100).default(''),
  note: z.string().max(160).default(''),
  callout: z.string().max(160).default(''),
  size: z.enum(['256', '512', '1024']).default('512'),
  color: z.enum(QR_COLORS).default('#111827'),
  background: z.enum(QR_BACKGROUNDS).default('#ffffff'),
  logo_size: z.enum(QR_LOGO_SIZES).default('14'),
  margin: z.enum(['4', '6', '8']).default('4'),
  logo: z.enum(['0', '1']).default('0'),
  template: z.enum(['plain', 'table', 'minimal']).default('plain'),
});
export type QrOptions = z.infer<typeof qrOptionsSchema>;
export const DEFAULT_QR_OPTIONS = qrOptionsSchema.parse({});
export function qrQuery(options: QrOptions) {
  return new URLSearchParams(options).toString();
}
export function stableQrOrigin(value = 'https://dine.huzstudio.com') {
  const url = new URL(value);
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/' ||
    url.origin.length > 200
  )
    throw new Error('QR_PUBLIC_ORIGIN geçerli bir HTTPS uygulama origin olmalıdır.');
  return url.origin;
}

export function qrDesignOptions(design: QrDesign, company: string): QrOptions {
  if (design === 'default') return { ...DEFAULT_QR_OPTIONS };
  return {
    ...DEFAULT_QR_OPTIONS,
    design,
    ...designCopy(design, company),
    background:
      design === 'scan'
        ? '#e4e2de'
        : design === 'thanks'
          ? '#ffd000'
          : design === 'member'
            ? '#f8f9fd'
            : DEFAULT_QR_OPTIONS.background,
  };
}
