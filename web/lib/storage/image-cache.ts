/** Process-local cache for immutable, authorized image references. Never caches access decisions. */
export class ImageCache {
  private entries = new Map<string, { bytes: Buffer; expires: number }>();
  private pending = new Map<string, Promise<Buffer | null>>();
  private size = 0;
  private readonly maxBytes: number;
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(maxBytes = 24 * 1024 * 1024, maxEntries = 128, ttlMs = 5 * 60 * 1000) {
    this.maxBytes = maxBytes;
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }

  async get(key: string, load: () => Promise<Buffer | null>): Promise<Buffer | null> {
    const cached = this.entries.get(key);
    if (cached) {
      this.entries.delete(key);
      if (cached.expires > Date.now()) {
        this.entries.set(key, cached);
        return cached.bytes;
      }
      this.size -= cached.bytes.length;
    }
    const pending = this.pending.get(key);
    if (pending) return pending;
    // Keep the in-flight registry bounded too; overflow requests still load normally.
    if (this.pending.size >= this.maxEntries) return load();
    const request = Promise.resolve()
      .then(load)
      .then((bytes) => {
        if (!bytes || bytes.length > this.maxBytes) return bytes;
        while (
          this.entries.size &&
          (this.size + bytes.length > this.maxBytes || this.entries.size >= this.maxEntries)
        ) {
          const oldest = this.entries.keys().next().value!;
          this.size -= this.entries.get(oldest)!.bytes.length;
          this.entries.delete(oldest);
        }
        this.entries.set(key, { bytes, expires: Date.now() + this.ttlMs });
        this.size += bytes.length;
        return bytes;
      })
      .finally(() => this.pending.delete(key));
    this.pending.set(key, request);
    return request;
  }
}
