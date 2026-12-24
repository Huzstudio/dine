import 'server-only';
import { applicationPath } from './navigation';
export async function serverApplicationPath(path: string) {
  return applicationPath(path, true);
}
