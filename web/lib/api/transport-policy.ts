export function mapKeys(value: unknown, mode: 'wire' | 'domain'): unknown {
  if (Array.isArray(value)) return value.map((item) => mapKeys(item, mode));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      mode === 'wire'
        ? key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
        : key.replace(/[A-Z]/g, (letter) => '_' + letter.toLowerCase()),
      mapKeys(item, mode),
    ]),
  );
}
export async function readBounded(
  stream: ReadableStream<Uint8Array> | null,
  maximum: number,
): Promise<Uint8Array> {
  if (!stream) return new Uint8Array();
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximum) {
        await reader.cancel();
        throw new Error('Dine response exceeds limit');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}
