import 'server-only';
import { readWorkspace } from '@/lib/api/workspace';
export async function domainProviderConfigured() {
  return (await readWorkspace()).domain_provider_configured === true;
}
