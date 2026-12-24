import assert from 'node:assert/strict';
import test from 'node:test';
import { imageType, ownsAsset, assetMime, assetAccept } from '../storage/image-validation.ts';

test('only PNG, JPEG and WebP signatures are recognized', () => {
  assert.equal(imageType(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])), 'image/png');
  assert.equal(imageType(new Uint8Array([255, 216, 255])), 'image/jpeg');
  assert.equal(imageType(new TextEncoder().encode('RIFF0000WEBP')), 'image/webp');
  assert.equal(imageType(new TextEncoder().encode('<svg></svg>')), null);
});

test('asset references are restricted to the authenticated user and image kind', () => {
  assert.equal(ownsAsset('onboarding/user-1/logo/test.png', 'user-1', 'logo'), true);
  assert.equal(ownsAsset('onboarding/user-2/logo/test.png', 'user-1', 'logo'), false);
  assert.equal(ownsAsset('onboarding/user-1/cover/test.png', 'user-1', 'logo'), false);
  assert.equal(ownsAsset('onboarding/user-1/logo/../test.png', 'user-1', 'logo'), false);
});

test('new uploads use the user ID root while old references remain compatible', () => {
  assert.equal(ownsAsset('user-1/logo/test.png', 'user-1', 'logo'), true);
  assert.equal(ownsAsset('user-1/cover/test.webp', 'user-1', 'cover'), true);
  assert.equal(ownsAsset('user-2/logo/test.png', 'user-1', 'logo'), false);
  assert.equal(ownsAsset('user-1/logo/../test.png', 'user-1', 'logo'), false);
});

test('file picker accepts extensions and normalizes missing browser MIME information', () => {
  assert.match(assetAccept('logo'), /\.jpg/);
  assert.match(assetAccept('logo'), /\.svg/);
  assert.doesNotMatch(assetAccept('cover'), /svg/);
  assert.equal(assetMime('POST.JPG', ''), 'image/jpeg');
  assert.equal(assetMime('logo.svg', 'application/octet-stream'), 'image/svg+xml');
  assert.equal(assetMime('post.jpg', 'image/jpg'), 'image/jpeg');
  assert.equal(assetMime('fake.jpg', 'text/html'), 'text/html');
});
