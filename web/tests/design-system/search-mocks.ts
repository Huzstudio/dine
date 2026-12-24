// This fixture must never mutate application data.
export async function createBackups() {
  throw new Error('Read-only search fixture');
}
