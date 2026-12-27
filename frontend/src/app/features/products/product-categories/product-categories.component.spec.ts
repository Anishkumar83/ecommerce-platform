import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ProductCategoriesComponent } from './product-categories.component';

const API = '/api/v1/product/';
const attribute = (referenceId: string, name: string, sortOrder: number) => ({ referenceId, name, multiple: false, sortOrder, activeCode: 'ACTV', version: 1, options: [] });
const ATTRIBUTES = [attribute('C', 'Colour', 1), attribute('F', 'Fabric', 2), attribute('P', 'Pattern', 3)];
const MEN = { referenceId: 'MEN', name: 'Men', description: 'For him', sortOrder: 2, activeCode: 'ACTV', version: 1, productCount: 1, parentReferenceId: null, childCount: 1, attributes: [{ attributeReferenceId: 'C', required: false }] };
const SHIRTS = { referenceId: 'SHIRTS', name: 'Shirts', description: null, sortOrder: 4, activeCode: 'ACTV', version: 7, productCount: 2, parentReferenceId: 'MEN', parentName: 'Men', childCount: 0, attributes: [{ attributeReferenceId: 'F', required: true }] };

describe('ProductCategoriesComponent', () => {
  let http: HttpTestingController;

  function open(categories: object[] = [MEN, SHIRTS], staff = true, attributes: object[] | null = ATTRIBUTES) {
    TestBed.configureTestingModule({
      imports: [ProductCategoriesComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: AuthService, useValue: { hasPermission: (p: string) => staff || p === 'PRODUCT_WRITE' } }],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductCategoriesComponent);
    fixture.detectChanges();
    const request = http.expectOne(API + 'attribute/list');
    if (attributes) request.flush({ data: attributes });
    else request.flush(null, { status: 404, statusText: 'Not Found' });
    http.expectOne(API + 'category/list').flush({ data: categories });
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const click = (label: string) => {
      const button = [...page.querySelectorAll<HTMLElement>('button')].find((b) => b.getAttribute('aria-label') === label || b.textContent!.trim() === label);
      button!.click();
      fixture.detectChanges();
    };
    return { fixture, page, click };
  }

  it('shows subcategories under their category, with their own and inherited details', () => {
    const { page, click } = open();
    expect(page.querySelector('.branch .count')!.textContent).toContain('3 products');
    expect(page.textContent).toContain('1 product not in a subcategory yet');
    expect(page.querySelector('.child')).toBeNull();
    click('Subcategories of Men');
    const tags = [...page.querySelectorAll('.child .tag')];
    expect(tags.map((t) => [t.textContent, t.classList.contains('inherited')])).toEqual([['Fabric*', false], ['Colour, from Men', true]]);
  });

  it('adds a subcategory in place, after the others', () => {
    const { fixture, page, click } = open();
    click('Subcategories of Men');
    click('Add subcategory to Men');
    const input = page.querySelector<HTMLInputElement>('.add-form input')!;
    input.value = ' Sweaters ';
    click('Add');
    const save = http.expectOne(API + 'category/save');
    expect(save.request.body).toMatchObject({ name: 'Sweaters', parentReferenceId: 'MEN', sortOrder: 5, activeCode: 'ACTV' });
    save.flush({ data: { ...SHIRTS, referenceId: 'SWEATERS', name: 'Sweaters' } });
    http.expectOne(API + 'category/list').flush({ data: [MEN, SHIRTS, { ...SHIRTS, referenceId: 'SWEATERS', name: 'Sweaters', sortOrder: 5 }] });
    fixture.detectChanges();
    expect(page.querySelectorAll('.child:not(.add)').length).toBe(2);
    expect(page.querySelector<HTMLInputElement>('.add-form input')!.value).toBe('');
  });

  it('attaches details, marks them required, and overrides an inherited one', () => {
    const { page, click } = open();
    click('Subcategories of Men');
    click('Edit Shirts');
    expect(page.querySelector('.details')!.textContent).toContain('From Men, optional');
    const press = (detail: string, choice: string) =>
      [...page.querySelectorAll<HTMLElement>(`.segmented[aria-label="${detail}"] button`)].find((b) => b.textContent === choice)!.click();
    press('Colour', 'Required');
    press('Fabric', 'Not used');
    press('Pattern', 'Optional');
    click('Save category');
    expect(http.expectOne(API + 'category/save').request.body).toMatchObject({
      referenceId: 'SHIRTS', version: 7, parentReferenceId: 'MEN',
      attributes: [{ attributeReferenceId: 'C', required: true }, { attributeReferenceId: 'P', required: false }],
    });
  });

  it('keeps a category with subcategories at the top', () => {
    const { page, click } = open();
    click('Edit Men');
    expect(page.querySelector<HTMLSelectElement>('#categoryParent')!.disabled).toBe(true);
    click('Save category');
    expect(http.expectOne(API + 'category/save').request.body.parentReferenceId).toBeNull();
  });

  it('only lets staff change anything', () => {
    const { page, click } = open(undefined, false);
    click('Subcategories of Men');
    expect(page.textContent).not.toContain('Add');
    expect(page.querySelector('[aria-label^="Edit"]')).toBeNull();
  });

  it('works with a service that knows neither subcategories nor details', () => {
    const { page, click } = open([{ referenceId: 'MEN', name: 'Men', description: null, sortOrder: 1, activeCode: 'ACTV', version: 1, productCount: 2 }], true, null);
    expect(page.querySelector('.count')!.textContent).toContain('2 products');
    click('Edit Men');
    click('Save category');
    expect(http.expectOne(API + 'category/save').request.body.attributes).toBeUndefined();
  });
});
