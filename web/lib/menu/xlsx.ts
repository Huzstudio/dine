import { unzipSync, zipSync, strToU8, strFromU8 } from 'fflate';
import { DOMParser, type Document, type Element } from '@xmldom/xmldom';
import { MAX_TRANSFER_BYTES } from './archive.ts';
const XML_LIMIT = 8 * 1024 * 1024;
function xml(text: string) {
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('XML entity ve DTD kabul edilmez.');
  return new DOMParser({
    onError: () => {
      throw new Error('Excel XML geçersiz.');
    },
  }).parseFromString(text, 'application/xml');
}
function elements(node: Document | Element, tag: string) {
  return Array.from(node.getElementsByTagNameNS('*', tag));
}
export function readXlsx(bytes: Uint8Array): string[][] {
  if (bytes.length > MAX_TRANSFER_BYTES) throw new Error('Dosya en fazla 2 MB olabilir.');
  let total = 0;
  const files = unzipSync(bytes, {
    filter: (file) => {
      total += file.originalSize;
      if (total > XML_LIMIT || file.originalSize > XML_LIMIT)
        throw new Error('Excel açılmış boyut sınırını aşıyor.');
      return /^xl\/(worksheets\/sheet[1-9][0-9]*\.xml|sharedStrings\.xml|workbook\.xml|_rels\/workbook\.xml\.rels)$/.test(
        file.name,
      );
    },
  });
  if (Object.values(files).reduce((sum, file) => sum + file.length, 0) > XML_LIMIT)
    throw new Error('Excel açılmış boyut sınırını aşıyor.');
  let worksheet = 'xl/worksheets/sheet1.xml';
  if (files['xl/workbook.xml']) {
    if (!files['xl/_rels/workbook.xml.rels'])
      throw new Error('Excel çalışma sayfası bağlantısı eksik.');
    const sheet = elements(xml(strFromU8(files['xl/workbook.xml'])), 'sheet')[0];
    const relation = elements(
      xml(strFromU8(files['xl/_rels/workbook.xml.rels'])),
      'Relationship',
    ).find((item) => item.getAttribute('Id') === sheet?.getAttribute('r:id'));
    const target = relation?.getAttribute('Target')?.replace(/^\/xl\//, '');
    if (
      !target ||
      !/^worksheets\/sheet[1-9][0-9]*\.xml$/.test(target) ||
      relation?.getAttribute('TargetMode') === 'External'
    )
      throw new Error('Excel çalışma sayfası bağlantısı geçersiz.');
    worksheet = `xl/${target}`;
  }
  if (!files[worksheet]) throw new Error('Excel ilk çalışma sayfası bulunamadı.');
  const shared = files['xl/sharedStrings.xml']
    ? elements(xml(strFromU8(files['xl/sharedStrings.xml'])), 'si').map((node) =>
        elements(node, 't')
          .map((t) => t.textContent ?? '')
          .join(''),
      )
    : [];
  const rows = elements(xml(strFromU8(files[worksheet])), 'row');
  if (rows.length > 2001) throw new Error('En fazla 2.000 ürün.');
  const parsed = rows
    .map((row) => {
      const result: string[] = [];
      for (const cell of elements(row, 'c')) {
        if (elements(cell, 'f').length)
          throw new Error('Formül hücreleri kabul edilmez; değer olarak yapıştırın.');
        const reference = cell.getAttribute('r') ?? '';
        const letters = /^[A-Z]+/.exec(reference)?.[0];
        if (!letters) throw new Error('Hücre adresi geçersiz.');
        const column =
          [...letters].reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1;
        if (column > 11) throw new Error('Excel en fazla 12 sütun olmalı.');
        if (column in result) throw new Error('Tekrarlı hücre adresi geçersiz.');
        const type = cell.getAttribute('t');
        const raw = elements(cell, 'v')[0]?.textContent ?? '';
        result[column] =
          type === 's'
            ? (shared[Number(raw)] ?? '')
            : type === 'inlineStr'
              ? elements(cell, 't')
                  .map((t) => t.textContent ?? '')
                  .join('')
              : raw;
      }
      return Array.from({ length: 12 }, (_, i) => result[i] ?? '');
    })
    .filter((row) => row.some(Boolean));
  const width = parsed[0]?.findLastIndex(Boolean) ?? -1;
  return parsed.map((row) => row.slice(0, Math.max(width + 1, row.findLastIndex(Boolean) + 1)));
}
const escape = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
export function writeXlsx(rows: string[][]): Uint8Array {
  const sheet = `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((row, i) => `<row r="${i + 1}">${row.map((cell, j) => `<c r="${String.fromCharCode(65 + j)}${i + 1}" t="inlineStr"><is><t xml:space="preserve">${escape(cell)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
  return zipSync(
    {
      '[Content_Types].xml': strToU8(
        '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      ),
      '_rels/.rels': strToU8(
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      ),
      'xl/workbook.xml': strToU8(
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Menu" sheetId="1" r:id="rId1"/></sheets></workbook>',
      ),
      'xl/_rels/workbook.xml.rels': strToU8(
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      ),
      'xl/worksheets/sheet1.xml': strToU8(sheet),
    },
    { level: 6 },
  );
}
