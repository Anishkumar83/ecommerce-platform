import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ProductFormComponent } from './product-form.component';

const API = '/api/v1/product/';
const category = (referenceId: string, name: string, parentReferenceId: string | null = null, activeCode = 'ACTV') => ({ referenceId, name, parentReferenceId, activeCode, sortOrder: 1, productCount: 0 });
const CATEGORIES = [category('MEN', 'Men'), category('SHIRTS', 'Shirts', 'MEN'), category('KNITS', 'Knits', 'MEN'), { ...category('HOME', 'Home'), sortOrder: 2 }];
const option = (referenceId: string, colorHex: string | null = null) => ({ referenceId, name: referenceId, colorHex, activeCode: 'ACTV' });
const COLOUR = { referenceId: 'COLOUR', name: 'Colour', multiple: true, required: false, inherited: true, options: [option('Navy', '#112244'), option('White', '#ffffff')] };
const FABRIC = { referenceId: 'FABRIC', name: 'Fabric', multiple: false, required: true, inherited: false, options: [option('Cotton'), option('Linen')] };
const PRODUCT = {
  referenceId: 'P1', version: 3, sellerPartyReferenceId: 'S1', sellerName: 'Alpha', categoryReferenceId: 'SHIRTS', categoryName: 'Shirts', sku: 'A1', name: 'Shirt',
  description: null, price: 10, currencyCode: 'INR', lowStockThreshold: 5, statusCode: 'DRAFT',
  details: [{ attributeReferenceId: 'FABRIC', name: 'Fabric', options: [{ referenceId: 'Linen', name: 'Linen', colorHex: null }] }],
};

describe('ProductFormComponent', () => {
  let http: HttpTestingController;

  function open(product?: object, categories: object[] = CATEGORIES) {
    TestBed.configureTestingModule({
      imports: [ProductFormComponent],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(product ? { id: 'P1' } : {}) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.detectChanges();
    http.expectOne(API + 'sellers').flush({ data: [{ partyReferenceId: 'S1', name: 'Alpha', canPublish: true }] });
    http.expectOne(API + 'category/list').flush({ data: categories });
    if (product) http.expectOne(API + 'detail').flush({ data: product });
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    return {
      form: fixture.componentInstance,
      page,
      chips: () => [...page.querySelectorAll('.chip')].map((c) => c.textContent!.trim()),
      choose: (name: string) => {
        [...page.querySelectorAll<HTMLElement>('.chip')].find((c) => c.textContent!.trim() === name)!.querySelector('input')!.click();
        fixture.detectChanges();
      },
      answer: (attributes: object[]) => {
        http.expectOne(API + 'category/attributes').flush({ data: attributes });
        fixture.detectChanges();
      },
      save: () => {
        fixture.componentInstance.save();
        fixture.detectChanges();
      },
    };
  }

  const complete = (form: ProductFormComponent) => form.form.patchValue({ name: 'Shirt', sku: 'A1', price: 10 });

  it('asks for the category in two steps, then for the details of that category', () => {
    const { form, page, chips, choose, answer, save } = open();
    expect(chips()).toEqual(['Men', 'Home']);
    choose('Men');
    expect(chips()).toEqual(['Men', 'Home', 'Knits', 'Shirts']);
    http.expectNone(API + 'category/attributes');
    complete(form);
    save();
    expect(page.textContent).toContain('Choose what kind of Men it is.');

    choose('Shirts');
    answer([COLOUR, FABRIC]);
    expect(page.textContent).toContain('Men / Shirts');
    expect(page.querySelectorAll('.swatch').length).toBe(2);
    expect(page.textContent).toContain('Still needed before it goes on sale: fabric');
    choose('Navy');
    choose('White');
    choose('Cotton');
    choose('Linen');
    save();
    expect(http.expectOne(API + 'create').request.body).toMatchObject({ categoryReferenceId: 'SHIRTS', optionReferenceIds: ['Navy', 'White', 'Linen'] });
  });

  it('keeps choices the new category also has, and brings the others back', () => {
    const { form, choose, answer, save } = open();
    choose('Men');
    choose('Shirts');
    answer([COLOUR, FABRIC]);
    choose('Navy');
    choose('Cotton');
    choose('Knits');
    answer([COLOUR]);
    complete(form);
    save();
    expect(http.expectOne(API + 'create').request.body.optionReferenceIds).toEqual(['Navy']);
    choose('Shirts');
    form.save();
    expect(http.expectOne(API + 'create').request.body.optionReferenceIds).toEqual(['Navy', 'Cotton']);
  });

  it('leaves the details alone when nobody changed them', () => {
    const { page, answer, save } = open(PRODUCT);
    answer([FABRIC]);
    expect(page.querySelector('.chip.on input:checked')).toBeTruthy();
    save();
    expect(http.expectOne(API + 'update').request.body.optionReferenceIds).toBeUndefined();
  });

  it('keeps showing an option that was switched off after it was chosen', () => {
    const { chips, answer, choose, save } = open(PRODUCT);
    answer([COLOUR, { ...FABRIC, options: [option('Cotton')] }]);
    expect(chips()).toContain('Linen');
    choose('Navy');
    save();
    expect(http.expectOne(API + 'update').request.body.optionReferenceIds).toEqual(['Navy', 'Linen']);
  });

  it('does not save a product on sale without a required detail, but does save a draft', () => {
    const sold = open({ ...PRODUCT, statusCode: 'ACTIVE', details: [] });
    sold.answer([FABRIC]);
    sold.save();
    http.expectNone(API + 'update');
    expect(sold.page.textContent).toContain('A product on sale needs it.');
    sold.choose('Cotton');
    sold.save();
    http.expectOne(API + 'update');

    TestBed.resetTestingModule();
    const draft = open({ ...PRODUCT, details: [] });
    draft.answer([FABRIC]);
    draft.save();
    http.expectOne(API + 'update');
  });

  it('lets a product stay in a main category that got subcategories later', () => {
    const { page, answer, save } = open({ ...PRODUCT, categoryReferenceId: 'MEN', categoryName: 'Men' });
    answer([]);
    expect(page.textContent).toContain('It sits directly in Men.');
    save();
    expect(http.expectOne(API + 'update').request.body.categoryReferenceId).toBe('MEN');
  });

  it('works with a service that knows neither subcategories nor details', () => {
    const { details, ...old } = PRODUCT;
    const { page, save } = open({ ...old, categoryReferenceId: 'HOME' }, [{ referenceId: 'HOME', name: 'Home', sortOrder: 1, activeCode: 'ACTV', productCount: 1 }]);
    http.expectOne(API + 'category/attributes').flush({ message: 'Not found' }, { status: 404, statusText: 'Not Found' });
    save();
    expect(page.querySelector('[role=alert]')).toBeNull();
    http.expectOne(API + 'update');
  });

  it('never clears the details when their list could not be loaded', () => {
    const { form, page, choose } = open(PRODUCT);
    http.expectOne(API + 'category/attributes').flush(null, { status: 500, statusText: 'Error' });
    choose('Knits');
    http.expectOne(API + 'category/attributes').flush({ message: 'Not now' }, { status: 500, statusText: 'Error' });
    form.save();
    expect(page).toBeTruthy();
    expect(http.expectOne(API + 'update').request.body.optionReferenceIds).toBeUndefined();
  });

  it('asks who it is for and which sizes it has, where the category wants to know', () => {
    const shoes = { ...category('SHOES', 'Shoes'), productAudience: 'CHOOSE', productSizes: ['41', '42'] };
    const { form, page, chips, choose, answer, save } = open(undefined, [shoes, category('HOME', 'Home')]);
    choose('Shoes');
    answer([]);
    expect(page.textContent).toContain('who it is made for, sizes');
    choose('Unisex');
    choose('42');
    complete(form);
    save();
    const body = http.expectOne(API + 'create').request.body;
    expect([body.audienceCode, body.sizeCodes]).toEqual(['UNISEX', ['42']]);
    choose('Home');
    answer([]);
    expect(chips()).toEqual(['Home', 'Shoes']);
  });
});
