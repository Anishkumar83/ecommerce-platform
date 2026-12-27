import { matching, optionChips, pathTo, readOptions, readPrice, toggled } from './filters';
import { Category, Facets } from './models';

const child = (referenceId: string, name: string): Category => ({ referenceId, name, count: 1, children: [] });
const CATEGORIES: Category[] = [
  { ...child('WOMEN', 'Women'), children: [child('W-SHIRTS', 'Shirts')] },
  { ...child('MEN', 'Men'), children: [child('M-SHIRTS', 'Shirts'), child('M-TEES', 'T-shirts')] },
  child('BAGS', 'Bags & accessories'),
];
const found = (text: string) => matching(CATEGORIES, text).map((m) => m.category.referenceId);

describe('filters in the address', () => {
  it('reads what is usable and ignores the rest', () => {
    expect(readOptions('A,B,,A, C')).toEqual(['A', 'B', 'C']);
    expect(readOptions()).toEqual([]);
    expect([readPrice('12.5'), readPrice('0'), readPrice('-1'), readPrice('cheap'), readPrice(''), readPrice()]).toEqual([12.5, 0, undefined, undefined, undefined, undefined]);
  });

  it('adds an option, and takes the address part away with the last one', () => {
    expect(toggled(['A'], 'B')).toBe('A,B');
    expect(toggled(['A', 'B'], 'A')).toBe('B');
    expect(toggled(['A'], 'A')).toBeNull();
  });

  it('names chosen options, and skips one that no longer exists', () => {
    const facets: Facets = { minPrice: null, maxPrice: null, currencyCode: null, attributes: [{ referenceId: 'FABRIC', name: 'Fabric', options: [{ referenceId: 'LINEN', name: 'Linen', colorHex: null, count: 2 }] }] };
    expect(optionChips(facets, ['LINEN', 'OLD'])).toEqual([{ key: 'LINEN', label: 'Linen', group: 'Fabric', colorHex: null, without: { options: 'OLD' } }]);
    expect(optionChips(null, ['LINEN'])).toEqual([]);
  });
});

describe('categories', () => {
  it('knows the way to a subcategory', () => {
    expect(pathTo(CATEGORIES, 'M-TEES').map((c) => c.referenceId)).toEqual(['MEN', 'M-TEES']);
    expect(pathTo(CATEGORIES, 'BAGS').map((c) => c.referenceId)).toEqual(['BAGS']);
    expect(pathTo(CATEGORIES, 'NOWHERE')).toEqual([]);
    expect(pathTo(CATEGORIES)).toEqual([]);
  });

  it('finds categories by the start of their words', () => {
    expect(found('shirt')).toEqual(['W-SHIRTS', 'M-SHIRTS', 'M-TEES']);
    expect(found('men shirts')).toEqual(['M-SHIRTS', 'M-TEES']);
    expect(found('T-Shirt')).toEqual(['M-TEES']);
    expect(found('men')).toEqual(['MEN']);
    expect(found('accessories')).toEqual(['BAGS']);
    expect(found('linen shirts')).toEqual([]);
    expect(found(' - ')).toEqual([]);
  });
});
