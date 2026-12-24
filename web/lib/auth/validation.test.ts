import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signupSchema, resetSchema } from './validation.ts';

const valid = {
  first_name: '  Ada  ',
  last_name: 'Yılmaz',
  email: 'ADA@example.com',
  password: 'long-password',
  business_name: 'Dine Cafe',
  captchaToken: 'challenge-token',
};

test('signup requires every requested field and a captcha token', () => {
  for (const key of Object.keys(valid)) {
    assert.equal(signupSchema.safeParse({ ...valid, [key]: '' }).success, false, key);
  }
});
test('signup normalizes names and email without changing the password', () => {
  const result = signupSchema.parse(valid);
  assert.equal(result.first_name, 'Ada');
  assert.equal(result.email, 'ada@example.com');
  assert.equal(result.password, valid.password);
});
test('signup rejects malformed email, weak password and oversized values', () => {
  for (const data of [
    { email: 'invalid' },
    { password: 'short' },
    { first_name: 'a'.repeat(81) },
    { business_name: 'a'.repeat(161) },
    { captchaToken: 'x'.repeat(2049) },
  ]) {
    assert.equal(signupSchema.safeParse({ ...valid, ...data }).success, false);
  }
});
test('password reset requires matching passwords', () => {
  assert.equal(
    resetSchema.safeParse({ password: 'long-password', confirm_password: 'different-password' })
      .success,
    false,
  );
  assert.equal(
    resetSchema.safeParse({ password: 'long-password', confirm_password: 'long-password' }).success,
    true,
  );
});
