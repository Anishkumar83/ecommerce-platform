import { Product, ProductCategory } from '../../core/models/product.models';
import { byMainCategory, categoryPaths, categoryTree, detailSummary, productCategoryPath } from './catalogue';

const category = (referenceId: string, sortOrder: number, parentReferenceId?: string) =>
  ({ referenceId, name: referenceId, sortOrder, parentReferenceId, activeCode: 'ACTV', productCount: 0 }) as ProductCategory;

describe('catalogue', () => {
  it('puts subcategories under their category, both in display order', () => {
    const tree = categoryTree([category('Knits', 2, 'Men'), category('Men', 2), category('Shirts', 1, 'Men'), category('Women', 1)]);
    expect(tree.map((b) => [b.category.name, b.children.map((c) => c.name)])).toEqual([['Women', []], ['Men', ['Shirts', 'Knits']]]);
  });

  it('keeps every category when the service does not know parents, or a parent is missing', () => {
    expect(categoryTree([category('Men', 1), category('Shirts', 2, 'gone')]).map((b) => b.category.name)).toEqual(['Men', 'Shirts']);
  });

  it('offers parents and children to filters', () => {
    expect(categoryPaths([category('Men', 1), category('Shirts', 1, 'Men')]).map((c) => c.label)).toEqual(['Men', 'Men / Shirts']);
  });

  it('describes a product, also one from the older service', () => {
    const old = { categoryName: 'Men' } as Product;
    expect([productCategoryPath(old), detailSummary(old)]).toEqual(['Men', '']);
    const option = (name: string) => ({ referenceId: name, name, colorHex: null });
    const shirt = {
      categoryName: 'Shirts', parentCategoryName: 'Men',
      details: [{ attributeReferenceId: 'F', name: 'Fabric', options: [option('Linen')] }, { attributeReferenceId: 'P', name: 'Pattern', options: [option('Checked')] }],
    } as Product;
    expect([productCategoryPath(shirt), detailSummary(shirt)]).toEqual(['Men / Shirts', 'Linen, Checked']);
  });

  it('adds subcategories up for the dashboard', () => {
    const categories = [category('Men', 1), category('Shirts', 1, 'Men'), category('Home', 2)];
    const count = (referenceId: string, n: number) => ({ referenceId, name: referenceId, count: n });
    expect(byMainCategory([count('Home', 4), count('Shirts', 3), count('Men', 2)], categories)).toEqual([count('Men', 5), count('Home', 4)]);
  });
});
