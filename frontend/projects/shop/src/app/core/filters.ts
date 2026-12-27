import { Category, Facets, Sort } from './models';

/** What the address says, as text. `options` holds the references of the chosen options, separated by commas. */
export interface Choice { options?: string; min?: string; max?: string }
export type Change = Record<string, string | number | null>;
/** One chosen filter, and the change to the address that takes it away. */
export interface Chip { key: string; label: string; group: string; colorHex: string | null; without: Change }

export const SORTS: Record<Sort, string> = { NEWEST: 'Newest first', TRENDING: 'Most bought lately', PRICE_LOW: 'Lowest price first', PRICE_HIGH: 'Highest price first' };

export const readOptions = (text?: string): string[] => [...new Set((text ?? '').split(',').map((ref) => ref.trim()).filter(Boolean))];

export function readPrice(text?: string): number | undefined {
  const price = text?.trim() ? Number(text) : NaN;
  return Number.isFinite(price) && price >= 0 ? price : undefined;
}

export function toggled(options: string[], reference: string): string | null {
  const next = options.includes(reference) ? options.filter((o) => o !== reference) : [...options, reference];
  return next.join(',') || null;
}

/** The chosen options that have a name. One that was switched off since the link was shared has none. */
export function optionChips(facets: Facets | null, options: string[]): Chip[] {
  return (facets?.attributes ?? []).flatMap((attribute) =>
    attribute.options
      .filter((o) => options.includes(o.referenceId))
      .map((o) => ({ key: o.referenceId, label: o.name, group: attribute.name, colorHex: o.colorHex, without: { options: toggled(options, o.referenceId) } })),
  );
}

/** The way from the top to a category: itself, or its parent and itself. */
export function pathTo(categories: Category[], reference?: string): Category[] {
  for (const top of categories) {
    if (top.referenceId === reference) return [top];
    const child = top.children.find((c) => c.referenceId === reference);
    if (child) return [top, child];
  }
  return [];
}

const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Categories somebody may mean by these words. "men shirts" finds the shirts for men, and "men" does not find Women. */
export function matching(categories: Category[], text: string): { category: Category; parent: Category | null }[] {
  const typed = words(text);
  if (!typed.length) return [];
  return categories
    .flatMap((top) => [{ category: top, parent: null as Category | null }, ...top.children.map((category) => ({ category, parent: top as Category | null }))])
    .filter(({ category, parent }) => {
      const own = words(category.name);
      const all = [...own, ...words(parent?.name ?? '')];
      return typed.every((t) => all.some((w) => w.startsWith(t))) && typed.some((t) => own.some((w) => w.startsWith(t)));
    });
}
