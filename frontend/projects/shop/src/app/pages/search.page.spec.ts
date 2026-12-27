import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SearchPage } from './search.page';

const product = (referenceId: string) => ({ referenceId, name: referenceId, price: 10, currencyCode: 'INR', categoryReferenceId: 'M-SHIRTS', categoryName: 'Shirts', sellerName: 'One', inStock: true, onlyLeft: null, maxQuantity: 5, imageReferences: [] });
const TREE = [{ referenceId: 'MEN', name: 'Men', count: 3, children: [{ referenceId: 'M-SHIRTS', name: 'Shirts', count: 2 }, { referenceId: 'M-TEES', name: 'T-shirts', count: 1 }] }];
const FACETS = {
  minPrice: 19.5, maxPrice: 120, currencyCode: 'INR',
  attributes: [
    { referenceId: 'FABRIC', name: 'Fabric', options: [{ referenceId: 'LINEN', name: 'Linen', colorHex: null, count: 2 }, { referenceId: 'COTTON', name: 'Cotton', colorHex: null, count: 4 }] },
    { referenceId: 'COLOUR', name: 'Colour', options: [{ referenceId: 'NAVY', name: 'Navy', colorHex: '#112244', count: 1 }] },
  ],
};

describe('SearchPage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const page = () => harness.routeNativeElement!;
  const text = (selector: string) => [...page().querySelectorAll(selector)].map((e) => e.textContent!.trim());
  const searches = () => http.match((r) => r.url.endsWith('/products/search') && r.body.size === 24);
  const filters = () => http.match('/api/v1/shop/products/filters');
  const answer = (requests: TestRequest[], ...items: string[]) => requests.filter((r) => !r.cancelled).forEach((r) => r.flush({ data: { items: items.map(product), totalElements: items.length, totalPages: 1 } }));

  async function open(url: string, categories: unknown = TREE) {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'search', component: SearchPage }], withComponentInputBinding()), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(url);
    http.expectOne('/api/v1/shop/categories').flush({ data: categories });
  }
  async function settle() {
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('asks for what the address says and shows it as chips', async () => {
    await open('/search?category=M-SHIRTS&options=LINEN,NAVY&min=20&stock=1&sort=PRICE_LOW');
    const [search] = searches();
    expect(search.request.body).toEqual({ categoryReferenceId: 'M-SHIRTS', optionReferenceIds: ['LINEN', 'NAVY'], minPrice: 20, inStockOnly: true, sort: 'PRICE_LOW', page: 0, size: 24 });
    const [filter] = filters();
    expect(filter.request.body).toEqual({ categoryReferenceId: 'M-SHIRTS', optionReferenceIds: ['LINEN', 'NAVY'], minPrice: 20, inStockOnly: true });
    answer([search], 'A');
    filter.flush({ data: FACETS });
    await settle();
    expect(text('.chips li')).toEqual(['Linen', 'Navy', 'From ₹20', 'Clear all']);
    expect(text('shop-crumbs li')).toEqual(['Everything', 'Men', 'Shirts']);
    expect(text('.beside a')).toEqual(['All men', 'Shirts', 'T-shirts']);
    expect(page().querySelectorAll('aside input[type=checkbox]:checked').length).toBe(2);
  });

  it('puts a choice into the address, starts at the first page again and keeps the rest', async () => {
    await open('/search?category=M-SHIRTS&options=LINEN&page=2&sort=PRICE_LOW');
    answer(searches(), 'A');
    filters()[0].flush({ data: FACETS });
    await settle();
    page().querySelectorAll<HTMLInputElement>('aside input[type=checkbox]')[1].click();
    await settle();
    expect(TestBed.inject(Router).url).toBe('/search?category=M-SHIRTS&options=LINEN,COTTON&sort=PRICE_LOW');
    expect(searches()[0].request.body.optionReferenceIds).toEqual(['LINEN', 'COTTON']);
    expect(filters().length).toBe(1);
  });

  it('removes one filter with its chip, and all of them at once', async () => {
    await open('/search?q=shirt&options=LINEN,COTTON&max=50');
    answer(searches(), 'A');
    filters()[0].flush({ data: FACETS });
    await settle();
    page().querySelector<HTMLElement>('[aria-label="Remove Fabric: Linen"]')!.click();
    await settle();
    expect(TestBed.inject(Router).url).toBe('/search?q=shirt&options=COTTON&max=50');
    page().querySelector<HTMLElement>('.chips .link')!.click();
    await settle();
    expect(TestBed.inject(Router).url).toBe('/search?q=shirt');
  });

  it('does not ask for the filters again when only the order changes', async () => {
    await open('/search?category=M-SHIRTS');
    answer(searches(), 'A');
    filters()[0].flush({ data: FACETS });
    await harness.navigateByUrl('/search?category=M-SHIRTS&sort=PRICE_HIGH');
    expect(searches().length).toBe(1);
    expect(filters().length).toBe(0);
  });

  it('sets a price range, and no limit where a handle stands at the end', async () => {
    await open('/search?category=M-SHIRTS');
    answer(searches(), 'A');
    filters()[0].flush({ data: FACETS });
    await settle();
    const [low, high] = page().querySelectorAll<HTMLInputElement>('aside input[type=range]');
    expect([low.min, low.max]).toEqual(['19', '120']);
    low.value = '40';
    low.dispatchEvent(new Event('input'));
    expect(TestBed.inject(Router).url).not.toContain('min');
    low.dispatchEvent(new Event('change'));
    await settle();
    expect(TestBed.inject(Router).url).toBe('/search?category=M-SHIRTS&min=40');
    high.value = '30'; // It cannot pass the other handle.
    high.dispatchEvent(new Event('input'));
    expect(high.value).toBe('40');
  });

  it('hides the price when the results have several currencies', async () => {
    await open('/search');
    answer(searches(), 'A');
    filters()[0].flush({ data: { ...FACETS, minPrice: null, maxPrice: null, currencyCode: null } });
    await settle();
    expect(page().querySelector('input[type=range]')).toBeNull();
    expect(text('aside summary')).toEqual(['Fabric', 'Colour']);
  });

  it('works with a server that has no subcategories and no filters', async () => {
    await open('/search?category=MEN', [{ referenceId: 'MEN', name: 'Men', count: 7 }]);
    answer(searches(), 'A', 'B');
    filters()[0].flush({ code: 'RESOURCE_NOT_FOUND' }, { status: 404, statusText: 'Not found' });
    await settle();
    expect(text('h1')).toEqual(['Men']);
    expect(page().querySelectorAll('shop-product-card').length).toBe(2);
    expect(page().querySelector('aside, .opener, shop-aisle-tiles, .beside')).toBeNull();
  });

  it('offers a way out when nothing fits', async () => {
    await open('/search?category=MEN&options=LINEN');
    answer(searches());
    filters()[0].flush({ data: FACETS });
    await settle();
    expect(text('.results > p')[0]).toContain('Take one away');
    page().querySelector<HTMLElement>('.results .btn-primary')!.click();
    await settle();
    expect(TestBed.inject(Router).url).toBe('/search?category=MEN');
  });
});
