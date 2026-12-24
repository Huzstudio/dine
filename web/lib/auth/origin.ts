const productionOrigins = [
  'https://dine.huzstudio.com',
  'https://huzstudio.com',
  'https://www.huzstudio.com',
];

export function authOrigin(
  requestOrigin: string | null,
  configuredUrl: string | undefined,
): string {
  const fallback = configuredUrl ? new URL(configuredUrl).origin : productionOrigins[0];
  if (requestOrigin && [...productionOrigins, fallback].includes(requestOrigin))
    return requestOrigin;
  return fallback;
}
