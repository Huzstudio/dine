import { sealData, unsealData } from 'iron-session';
const purpose = 'dine-public-render-v1';
export const internalRouteHeader = 'x-huzstudio-dine-render';
function password() {
  const value = process.env.DINE_SESSION_PASSWORD;
  if (!value || value.length < 32) throw new Error('Dine session configuration is required');
  return value;
}
export async function sealPublicRoute(path: string) {
  return sealData({ purpose, path }, { password: password(), ttl: 30 });
}
export async function validPublicRoute(value: string | null, path: string) {
  if (!value || value.length > 4096) return false;
  try {
    const data = await unsealData<{ purpose?: string; path?: string }>(value, {
      password: password(),
      ttl: 30,
    });
    return data.purpose === purpose && data.path === path;
  } catch {
    return false;
  }
}
