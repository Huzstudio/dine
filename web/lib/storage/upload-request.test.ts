import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_UPLOAD_REQUEST_BYTES, readAssetForm, UploadRequestError } from './upload-request.ts';

test('multipart upload parsing preserves file and kind', async () => {
  const body = new FormData();
  body.set('kind', 'logo');
  body.set('file', new File(['image'], 'logo.webp', { type: 'image/webp' }));
  const parsed = await readAssetForm(new Request('http://localhost/api', { method: 'POST', body }));
  assert.equal(parsed.get('kind'), 'logo');
  assert.ok(parsed.get('file') instanceof File);
});
test('upload body is bounded even without Content-Length', async () => {
  const body = new Uint8Array(MAX_UPLOAD_REQUEST_BYTES + 1);
  await assert.rejects(
    readAssetForm(
      new Request('http://localhost/api', {
        method: 'POST',
        headers: { 'content-type': 'multipart/form-data; boundary=test' },
        body,
      }),
    ),
    (error: unknown) => error instanceof UploadRequestError && error.status === 413,
  );
});
test('wrong content type and malformed multipart produce validation errors', async () => {
  await assert.rejects(
    readAssetForm(new Request('http://localhost/api', { method: 'POST', body: '{}' })),
    UploadRequestError,
  );
  await assert.rejects(
    readAssetForm(
      new Request('http://localhost/api', {
        method: 'POST',
        headers: { 'content-type': 'multipart/form-data; boundary=test' },
        body: 'invalid',
      }),
    ),
    (error: unknown) => error instanceof UploadRequestError && error.status === 400,
  );
});
