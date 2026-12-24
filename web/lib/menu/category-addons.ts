import type { CustomerProduct } from './public.ts';

type Group = CustomerProduct['option_groups'][number];
type Category = {
  description: string;
  products: { option_groups: Group[] }[];
};

/** Keep product labels intact while using the category's declared label for its shared footer. */
export function sharedCategoryAddons(category: Category): Group[] {
  const signature = (group: Group) =>
    JSON.stringify({
      kind: group.kind,
      min_selections: group.min_selections,
      max_selections: group.max_selections,
      options: group.options.map(({ name, price_minor, is_available }) => ({
        name,
        price_minor,
        is_available,
      })),
    });
  const declared = category.products
    .flatMap((product) => product.option_groups)
    .filter((group) => category.description.startsWith(`${group.name}:`));
  const candidates = [...declared, ...(category.products[0]?.option_groups ?? [])];
  const selected = new Set<string>();
  return candidates.filter((group) => {
    const key = signature(group);
    const categoryLabel = category.description.startsWith(`${group.name}:`);
    if (group.kind !== 'addon' || !group.options.length || selected.has(key)) return false;
    const shared = category.products.every((product) =>
      product.option_groups.some(
        (candidate) =>
          (categoryLabel || candidate.name === group.name) && signature(candidate) === key,
      ),
    );
    if (shared) selected.add(key);
    return shared;
  });
}
