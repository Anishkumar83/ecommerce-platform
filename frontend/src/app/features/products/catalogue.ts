import { Product, ProductCategory } from '../../core/models/product.models';

export interface CategoryBranch {
  category: ProductCategory;
  children: ProductCategory[];
}

const inOrder = (a: ProductCategory, b: ProductCategory) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);

/** Main categories with their subcategories, both in display order. */
export function categoryTree(categories: ProductCategory[]): CategoryBranch[] {
  const known = new Set(categories.map((c) => c.referenceId));
  return categories
    .filter((c) => !c.parentReferenceId || !known.has(c.parentReferenceId))
    .sort(inOrder)
    .map((category) => ({
      category,
      children: categories.filter((c) => c.parentReferenceId === category.referenceId).sort(inOrder),
    }));
}

/** "Men / Shirts", or just "Men" at the top. */
export const pathOf = (name: string, parentName?: string | null) => (parentName ? `${parentName} / ${name}` : name);

export const productCategoryPath = (p: Product) => pathOf(p.categoryName, p.parentCategoryName);

/** Every category after its parent, for filters that offer both. */
export const categoryPaths = (categories: ProductCategory[]) =>
  categoryTree(categories).flatMap(({ category, children }) => [
    { referenceId: category.referenceId, label: category.name },
    ...children.map((c) => ({ referenceId: c.referenceId, label: pathOf(c.name, category.name) })),
  ]);

/** "Linen, Checked" */
export const detailSummary = (p: Product) => (p.details ?? []).flatMap((d) => d.options.map((o) => o.name)).join(', ');

/** Adds subcategories up into their main category, largest first. Two of them may share a name, such as Shirts. */
export function byMainCategory(counts: { referenceId: string; name: string; count: number }[], categories: ProductCategory[]) {
  const totals = new Map<string, { referenceId: string; name: string; count: number }>();
  for (const entry of counts) {
    const parentId = categories.find((c) => c.referenceId === entry.referenceId)?.parentReferenceId;
    const main = categories.find((c) => c.referenceId === parentId) ?? entry;
    const total = totals.get(main.referenceId) ?? { referenceId: main.referenceId, name: main.name, count: 0 };
    totals.set(main.referenceId, { ...total, count: total.count + entry.count });
  }
  return [...totals.values()].sort((a, b) => b.count - a.count);
}
