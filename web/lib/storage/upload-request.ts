import { MAX_IMAGE_BYTES } from './image-validation.ts';

const MULTIPART_OVERHEAD_BYTES = 64 * 1024;
export const MAX_UPLOAD_REQUEST_BYTES = MAX_IMAGE_BYTES + MULTIPART_OVERHEAD_BYTES;
export class UploadRequestError extends Error {
  readonly status: 400 | 413;
  constructor(message: string, status: 400 | 413) {
    super(message);
    this.status = status;
  }
}

// Content-Length can be absent or forged. Bound the actual stream before multipart parsing.
export async function readAssetForm(request: Request): Promise<FormData> {
  if (!request.headers.get('content-type')?.startsWith('multipart/form-data;'))
    throw new UploadRequestError('Geçerli bir yükleme isteği gönderin.', 400);
  if (Number(request.headers.get('content-length')) > MAX_UPLOAD_REQUEST_BYTES)
    throw new UploadRequestError('Görsel en fazla 5 MB olabilir.', 413);
  if (!request.body) throw new UploadRequestError('Görsel dosyası eksik.', 400);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_UPLOAD_REQUEST_BYTES) {
        await reader.cancel();
        throw new UploadRequestError('Görsel en fazla 5 MB olabilir.', 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return await new Response(body, { headers: request.headers }).formData();
  } catch {
    throw new UploadRequestError('Yükleme isteği okunamadı.', 400);
  }
}
