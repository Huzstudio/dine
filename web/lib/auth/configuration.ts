import 'server-only';
import { resolveDineConfiguration } from './policy';
export function configuration() {
  return resolveDineConfiguration(process.env);
}
