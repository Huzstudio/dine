import test from 'node:test';
import assert from 'node:assert/strict';
import {
  companySlug,
  customDomainSchema,
  subdomainSchema,
  dineSubdomainSchema,
  generatedSubdomain,
} from '../domains/validation.ts';
test('company names normalize Turkish characters and stay inside DNS label length with six digits', () => {
  assert.equal(companySlug('İşletme Çığ Özel Mağazası'), 'isletme-cig-ozel-magazasi');
  assert.equal(companySlug('🔥'), 'isletme');
  assert.ok(`${companySlug('a'.repeat(200))}-123456`.length <= 63);
});
test('subdomains reject reserved names, dots and malformed DNS labels', () => {
  for (const value of [
    'www',
    'api',
    'admin',
    'foo.bar',
    '-foo',
    'foo-',
    'foo--bar',
    'ıslak',
    'a'.repeat(64),
  ])
    assert.equal(subdomainSchema.safeParse(value).success, false);
  assert.equal(subdomainSchema.parse(' Sirket-123456 '), 'sirket-123456');
});
test('custom domains reject platform hosts, URLs, IPs and malformed labels', () => {
  for (const value of [
    'huzstudio.com',
    'foo.huzstudio.com',
    'https://firma.com',
    'firma.com/path',
    '127.0.0.1',
    'localhost',
    'a..com',
    '-a.com',
  ])
    assert.equal(customDomainSchema.safeParse(value).success, false);
  for (const value of ['firma.com', 'menu.firma.com', 'firma.com.tr'])
    assert.equal(customDomainSchema.safeParse(value).success, true);
});

test('Dine write paths always append one suffix and generated labels stay within 63 characters', () => {
  assert.equal(dineSubdomainSchema.parse('Yalibahce'), 'yalibahce-dine');
  assert.equal(dineSubdomainSchema.parse('yalibahce-dine'), 'yalibahce-dine');
  assert.equal(generatedSubdomain('a'.repeat(200), 123456).length, 63);
  assert.ok(generatedSubdomain('Yalıbahçe', 123456).endsWith('-dine'));
  assert.throws(() => dineSubdomainSchema.parse('a'.repeat(59)));
});
