import test from 'node:test';
import assert from 'node:assert/strict';
import { qrIdentitySchema, qrIdentityColumn, shortQrIdSchema } from './identity.ts';

test('QR identities accept readable short codes, backend codes and existing printed UUIDs', () => {
  const short = 'm7k4n9x2b6rp';
  const backend = '91009b0a46cfeb4c';
  const legacy = '5b934ebd-3d4c-47f3-b987-420af9f35d31';
  assert.equal(shortQrIdSchema.parse(short), short);
  assert.equal(qrIdentitySchema.parse(backend), backend);
  assert.equal(qrIdentitySchema.parse(legacy), legacy);
  assert.equal(qrIdentityColumn(short), 'qr_id');
  assert.equal(qrIdentityColumn(backend), 'qr_id');
  assert.equal(qrIdentityColumn(legacy), 'id');
});

test('QR identities reject ambiguous characters, wrong lengths and query injection', () => {
  for (const value of [
    'm7k4n9x2b6r',
    'm7k4n9x2b6rpp',
    '91009b0a46cfeb4',
    '91009b0a46cfeb4c0',
    '91009B0A46CFEB4C',
    'M7k4n9x2b6rp',
    'm7k4n9x2b6r0',
    'm7k4n9x2b6ro',
    'm7k4n9x2b6r1',
    'm7k4n9x2b6ri',
    'm7k4n9x2b6rl',
    'm7k4-n9x2b6r',
    'id.eq.anything',
    '../dashboard',
    '',
  ])
    assert.equal(qrIdentitySchema.safeParse(value).success, false, value);
});
