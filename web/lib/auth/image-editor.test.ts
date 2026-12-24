import assert from 'node:assert/strict';
import test from 'node:test';
import { cropGeometry } from '../images/crop.ts';
import { assetLimit, allowedAssetType } from '../storage/image-validation.ts';
import { sanitizeSvg } from '../storage/svg.ts';

test('logo allows SVG and has a 2 MB limit while cover stays raster and 5 MB', () => {
  assert.equal(assetLimit('logo'), 2 * 1024 * 1024);
  assert.equal(assetLimit('cover'), 5 * 1024 * 1024);
  assert.equal(allowedAssetType('image/svg+xml', 'logo'), true);
  assert.equal(allowedAssetType('image/svg+xml', 'cover'), false);
});

test('crop covers the viewport and clamps movement before and after rotation', () => {
  assert.deepEqual(cropGeometry(1000, 500, 0, 300, 300, 1, 10000, 10000), {
    scale: 0.6,
    x: 150,
    y: 0,
  });
  assert.deepEqual(cropGeometry(1000, 500, 90, 300, 300, 1, 10000, 10000), {
    scale: 0.6,
    x: 0,
    y: 150,
  });
  assert.deepEqual(cropGeometry(1000, 500, 0, 300, 300, 2, -10000, -10000), {
    scale: 1.2,
    x: -450,
    y: -150,
  });
});

test('SVG preserves vector shapes but strips script, event handlers and external content', () => {
  const clean = sanitizeSvg(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="alert(1)"><script>alert(1)</script><foreignObject/><image href="https://evil.test/x"/><path d="M0 0L10 10" fill="red"/><use href="https://evil.test/x"/><g style="fill:url(https://evil.test/x)"/></svg>',
  );
  assert.match(clean, /viewBox="0 0 10 10"/);
  assert.match(clean, /<path/);
  assert.doesNotMatch(clean, /script|onload|foreignObject|https:\/\/evil|<image/);
});

test('SVG rejects XML entities and malformed documents', () => {
  assert.throws(() =>
    sanitizeSvg('<!DOCTYPE svg [<!ENTITY x "test">]><svg xmlns="http://www.w3.org/2000/svg"/>'),
  );
  assert.throws(() => sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><path></svg>'));
});
