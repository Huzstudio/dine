import 'server-only';
import type { Json } from './records';
import { json, result, workspaceRequest } from './http';
import { saveWorkspace } from './workspace';

type CommandResults = {
  save_menu: string;
  save_menu_category: string;
  save_menu_product: string;
  duplicate_menu: string;
  duplicate_menu_product: string;
  delete_menu_entry: null;
  reorder_menu_entries: null;
  bulk_update_menu_products: number;
  shift_menu_entry: null;
  read_menu_draft: Json;
  change_menu_publication: number;
  save_menu_experience: null;
  save_restaurant_information: string;
  export_menu_archive: Json;
  import_menu_archive: string;
  create_menu_backup: string;
  restore_menu_backup: string;
  read_menu_backup: Json;
  unused_menu_assets: Json;
  invalid_transfer_images: string[];
  reserve_import_preview: null;
  record_menu_error: null;
};
const segment = (value: unknown) => encodeURIComponent(String(value ?? ''));
export async function command<K extends keyof CommandResults>(
  operation: K,
  parameters: Record<string, unknown> = {},
) {
  return result<CommandResults[K]>(async () => {
    const p = parameters;
    const menu = '/menus/' + segment(p.target_menu);
    let path: string,
      method = 'POST',
      body: unknown = p;
    switch (operation) {
      case 'save_menu':
        path = p.target_menu ? menu : '/menus';
        method = p.target_menu ? 'PUT' : 'POST';
        body = { ...(p.data as object), expected_updated_at: p.expected_updated_at };
        break;
      case 'save_menu_category':
        path = menu + '/categories' + (p.target_category ? '/' + segment(p.target_category) : '');
        method = p.target_category ? 'PUT' : 'POST';
        body = { ...(p.data as object), expected_updated_at: p.expected_updated_at };
        break;
      case 'save_menu_product':
        path = menu + '/products' + (p.target_product ? '/' + segment(p.target_product) : '');
        method = p.target_product ? 'PUT' : 'POST';
        body = { ...(p.data as object), expected_updated_at: p.expected_updated_at };
        break;
      case 'duplicate_menu':
        path = menu + '/duplicate';
        break;
      case 'duplicate_menu_product':
        path = menu + '/products/' + segment(p.target_product) + '/duplicate';
        break;
      case 'delete_menu_entry':
        path =
          p.entity_kind === 'menu'
            ? menu
            : menu +
              '/' +
              (p.entity_kind === 'category' ? 'categories' : 'products') +
              '/' +
              segment(p.target_id);
        method = 'DELETE';
        break;
      case 'reorder_menu_entries':
        path = menu + '/reorder';
        break;
      case 'bulk_update_menu_products':
        path = menu + '/bulk-products';
        break;
      case 'shift_menu_entry':
        path = menu + '/shift';
        break;
      case 'read_menu_draft':
        path = menu + '/draft';
        method = 'GET';
        break;
      case 'change_menu_publication':
        path = menu + '/publication';
        break;
      case 'save_menu_experience':
        path = menu + '/experience';
        method = 'PUT';
        break;
      case 'save_restaurant_information': {
        const saved = await saveWorkspace({
          business_information: p.business,
          expected_revision: p.expected_revision,
        });
        return saved.business_revision as CommandResults[K];
      }
      case 'export_menu_archive':
        path = menu + '/archive';
        method = 'GET';
        break;
      case 'import_menu_archive':
        path = '/archives/import';
        body = p.payload;
        break;
      case 'create_menu_backup':
        path = '/backups';
        break;
      case 'restore_menu_backup':
        path = '/backups/' + segment(p.backup_id) + '/restore';
        break;
      case 'read_menu_backup':
        path = '/backups/' + segment(p.backup_id);
        method = 'GET';
        break;
      case 'unused_menu_assets':
        path = '/assets/unused';
        method = p.claim ? 'POST' : 'GET';
        break;
      case 'invalid_transfer_images':
        path = '/archives/validate-images';
        break;
      case 'reserve_import_preview':
        path = '/archives/preview';
        break;
      case 'record_menu_error':
        path = '/operation-events';
        break;
      default:
        throw new Error('Unsupported Dine operation');
    }
    const value = await workspaceRequest<unknown>(path, {
      method,
      ...(method === 'GET' ? {} : json(body)),
    });
    if (
      [
        'save_menu',
        'save_menu_category',
        'save_menu_product',
        'duplicate_menu',
        'duplicate_menu_product',
        'import_menu_archive',
        'create_menu_backup',
        'restore_menu_backup',
      ].includes(operation)
    )
      return (
        typeof value === 'string' ? value : (value as { id: string }).id
      ) as CommandResults[K];
    if (operation === 'change_menu_publication')
      return (
        typeof value === 'number' ? value : (value as { revision: number }).revision
      ) as CommandResults[K];
    if (operation === 'bulk_update_menu_products')
      return (
        typeof value === 'number' ? value : (value as { count: number }).count
      ) as CommandResults[K];
    return value as CommandResults[K];
  });
}
export const api = { command };
