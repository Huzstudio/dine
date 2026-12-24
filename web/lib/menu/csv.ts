import { validationIssueMessage } from '../i18n/validation.ts';
import { translator } from '../i18n/translate.ts';
import type { Locale } from '../i18n/config.ts';
import { decimalToMinor, minorToDecimal } from './management.ts';
import { archiveSchema, MAX_TRANSFER_BYTES, type MenuArchive } from './archive.ts';
export const TRANSFER_COLUMNS = [
  'category',
  'name',
  'price',
  'description',
  'ingredients',
  'allergens',
  'tags',
  'visible',
  'available',
  'featured',
  'image_key',
  'options',
] as const;
export function parseCsv(text: string): string[][] {
  if (new TextEncoder().encode(text).length > MAX_TRANSFER_BYTES)
    throw new Error('Dosya en fazla 2 MB olabilir.');
  text = text.replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/, 1)[0];
  const separator = first.includes(';') && !first.includes(',') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [],
    cell = '',
    quoted = false,
    closed = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else cell += char;
    } else if (char === '"') {
      if (cell || closed) throw new Error('CSV tırnak yapısı geçersiz.');
      quoted = true;
    } else if (char === separator) {
      row.push(cell);
      cell = '';
      closed = false;
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
      closed = false;
    } else {
      if (closed) throw new Error('CSV tırnak sonrası değer geçersiz.');
      cell += char;
    }
    if (rows.length > 2001 || cell.length > 65536)
      throw new Error('Dosya satır veya hücre sınırını aşıyor.');
  }
  if (quoted) throw new Error('CSV tırnağı kapanmamış.');
  row.push(cell);
  if (row.some(Boolean)) rows.push(row);
  return rows;
}
export type ImportReport = {
  archive: MenuArchive | null;
  errors: { row: number; message: string }[];
};
const bool = (value: string, fallback: boolean) => {
  if (!value) return fallback;
  if (['true', '1'].includes(value)) return true;
  if (['false', '0'].includes(value)) return false;
  throw new Error('Durum alanı true veya false olmalı.');
};
export function rowsToArchive(
  rows: string[][],
  name: string,
  currency: string,
  locale: Locale = 'tr',
): ImportReport {
  const t = translator(locale);
  const errors: ImportReport['errors'] = [];
  const header = rows[0]?.map((value) => value.trim()) ?? [];
  if (
    !['category', 'name', 'price'].every((key) => header.includes(key)) ||
    new Set(header).size !== header.length ||
    header.some((key) => !TRANSFER_COLUMNS.some((column) => column === key))
  )
    return {
      archive: null,
      errors: [
        {
          row: 1,
          message:
            'category, name, price sütunları gerekli; desteklenmeyen veya tekrarlı sütun var.',
        },
      ],
    };
  if (rows.length > 2001)
    return { archive: null, errors: [{ row: 1, message: 'En fazla 2.000 ürün.' }] };
  const categories = new Map<string, unknown[]>();
  rows.slice(1).forEach((cells, index) => {
    try {
      if (cells.length !== header.length) throw new Error('Sütun sayısı başlıkla eşleşmiyor.');
      const values = Object.fromEntries(header.map((key, i) => [key, cells[i] ?? '']));
      if (!values.category.trim() || values.category.length > 160)
        throw new Error('Geçerli kategori adı girin.');
      const product = {
        name: values.name,
        description: values.description ?? '',
        price_minor: decimalToMinor(values.price),
        ingredients: values.ingredients ?? '',
        allergens: (values.allergens ?? '').split('|').filter(Boolean),
        tags: (values.tags ?? '').split('|').filter(Boolean),
        is_visible: bool(values.visible, true),
        is_available: bool(values.available, true),
        is_featured: bool(values.featured, false),
        image_key: values.image_key ?? '',
        option_groups: values.options ? JSON.parse(values.options) : [],
      };
      const probe = archiveSchema.safeParse({
        format: 1,
        menu: { name, currency },
        categories: [{ name: values.category, products: [product] }],
      });
      if (!probe.success)
        throw new Error(
          probe.error.issues
            .map((issue) => `${issue.path.join('.')}: ${validationIssueMessage(issue, locale)}`)
            .slice(0, 3)
            .join('; '),
        );
      const products = categories.get(values.category) ?? [];
      products.push(product);
      categories.set(values.category, products);
    } catch (error) {
      errors.push({
        row: index + 2,
        message:
          error instanceof SyntaxError
            ? t('Seçenekleri ve seçilen kayıtları kontrol edin.')
            : error instanceof Error
              ? t(error.message)
              : t('Satır geçersiz.'),
      });
    }
  });
  if (errors.length) return { archive: null, errors };
  const result = archiveSchema.safeParse({
    format: 1,
    menu: { name, currency },
    categories: [...categories].map(([name, products]) => ({ name, products })),
  });
  return result.success
    ? { archive: result.data, errors: [] }
    : {
        archive: null,
        errors: [
          {
            row: 1,
            message: result.error.issues
              .map((issue) => `${issue.path.join('.')}: ${validationIssueMessage(issue, locale)}`)
              .join('; '),
          },
        ],
      };
}
export function archiveRows(value: MenuArchive): string[][] {
  return [
    [...TRANSFER_COLUMNS],
    ...value.categories.flatMap((c) =>
      c.products.map((p) => [
        c.name,
        p.name,
        minorToDecimal(p.price_minor),
        p.description,
        p.ingredients,
        p.allergens.join('|'),
        p.tags.join('|'),
        String(p.is_visible),
        String(p.is_available),
        String(p.is_featured),
        p.image_key,
        JSON.stringify(p.option_groups),
      ]),
    ),
  ];
}
export function csvExport(rows: string[][]) {
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map(
            (cell) =>
              '"' +
              (/^\s*[=+\-@]|^[\t\r]/.test(cell) ? "'" + cell : cell).replaceAll('"', '""') +
              '"',
          )
          .join(','),
      )
      .join('\r\n')
  );
}
