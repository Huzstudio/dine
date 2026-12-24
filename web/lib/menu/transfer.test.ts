import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, rowsToArchive, csvExport, archiveRows } from './csv.ts';
import { readXlsx, writeXlsx } from './xlsx.ts';
import { zipSync, strToU8, unzipSync } from 'fflate';
test('CSV supports quotes/newlines/semicolon and rejects malformed rows', () => {
  assert.deepEqual(parseCsv('category;name;price\r\nYemek;"Çorba\nözel";125.50'), [
    ['category', 'name', 'price'],
    ['Yemek', 'Çorba\nözel', '125.50'],
  ]);
  assert.throws(() => parseCsv('"missing'));
  assert.equal(
    rowsToArchive(
      [
        ['category', 'name', 'price'],
        ['Yemek', 'Çorba', 'letters'],
      ],
      'Menu',
      'TRY',
    ).errors[0].row,
    2,
  );
});
test('Excel/CSV roundtrip preserves product fields, options, integer cents and UTF8', () => {
  const r = rowsToArchive(
    [
      ['category', 'name', 'price'],
      ['Yemek', 'Çorba', '125,50'],
    ],
    'Menu',
    'TRY',
  );
  assert.ok(r.archive);
  const rows = archiveRows(r.archive);
  assert.deepEqual(readXlsx(writeXlsx(rows)), rows);
  assert.equal(
    rowsToArchive(parseCsv(csvExport(rows)), 'Menu', 'TRY').archive?.categories[0].products[0]
      .price_minor,
    12550,
  );
});
test('spreadsheet formulas and XML entity payloads fail closed; exports neutralize formula injection', () => {
  assert.ok(csvExport([['=HYPERLINK("x")']]).includes("'=HYPERLINK"));
  assert.throws(() =>
    readXlsx(
      zipSync({
        'xl/worksheets/sheet1.xml': strToU8(
          '<worksheet><row><c r="A1"><f>1+1</f><v>2</v></c></row></worksheet>',
        ),
      }),
    ),
  );
  assert.throws(() =>
    readXlsx(
      zipSync({
        'xl/worksheets/sheet1.xml': strToU8(
          '<!DOCTYPE x [<!ENTITY a SYSTEM "file:///etc/passwd">]><worksheet/>',
        ),
      }),
    ),
  );
});

test('Excel accepts minimal headers and bounds inflated zip and product counts', () => {
  assert.deepEqual(
    readXlsx(
      writeXlsx([
        ['category', 'name', 'price'],
        ['Food', 'Soup', '100'],
      ]),
    ),
    [
      ['category', 'name', 'price'],
      ['Food', 'Soup', '100'],
    ],
  );
  assert.throws(() =>
    readXlsx(zipSync({ 'xl/worksheets/sheet1.xml': strToU8(' '.repeat(9 * 1024 * 1024)) })),
  );
  assert.equal(
    rowsToArchive(
      [
        ['category', 'name', 'price'],
        ...Array.from({ length: 2001 }, () => ['Food', 'Soup', '100']),
      ],
      'Menu',
      'TRY',
    ).archive,
    null,
  );
});

test('Excel follows the first sheet relationship and rejects duplicate cells and external targets', () => {
  const files = unzipSync(
    writeXlsx([
      ['category', 'name', 'price'],
      ['Food', 'Wrong', '1'],
    ]),
  );
  files['xl/workbook.xml'] = strToU8(
    '<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet r:id="rId2"/></sheets></workbook>',
  );
  files['xl/_rels/workbook.xml.rels'] = strToU8(
    '<Relationships><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>',
  );
  files['xl/worksheets/sheet2.xml'] = strToU8(
    '<x:worksheet xmlns:x="urn:sheet"><x:row><x:c r="A1" t="inlineStr"><x:is><x:t>Chosen</x:t></x:is></x:c></x:row></x:worksheet>',
  );
  assert.deepEqual(readXlsx(zipSync(files)), [['Chosen']]);
  files['xl/_rels/workbook.xml.rels'] = strToU8(
    '<Relationships><Relationship Id="rId2" Target="https://evil.example/test" TargetMode="External"/></Relationships>',
  );
  assert.throws(() => readXlsx(zipSync(files)));
  assert.throws(() =>
    readXlsx(
      zipSync({
        'xl/worksheets/sheet1.xml': strToU8(
          '<worksheet><row><c r="A1"/><c r="A1"/></row></worksheet>',
        ),
      }),
    ),
  );
  assert.ok(csvExport([['  =HYPERLINK("x")']]).includes("'  =HYPERLINK"));
});
