import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProductAttributesComponent } from './product-attributes.component';

const API = '/api/v1/product/';
const COLOUR = {
  referenceId: 'C', name: 'Colour', multiple: true, sortOrder: 4, activeCode: 'ACTV', version: 2,
  options: [
    { referenceId: 'NAVY', name: 'Navy', colorHex: '#112244', activeCode: 'ACTV' },
    { referenceId: 'WHITE', name: 'White', colorHex: '#ffffff', activeCode: 'ACTV' },
  ],
};

describe('ProductAttributesComponent', () => {
  let http: HttpTestingController;

  function open() {
    TestBed.configureTestingModule({ imports: [ProductAttributesComponent], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductAttributesComponent);
    fixture.detectChanges();
    http.expectOne(API + 'attribute/list').flush({ data: [COLOUR] });
    http.expectOne(API + 'category/list').flush({ data: [{ referenceId: 'SHIRTS', name: 'Shirts', parentName: 'Men', attributes: [{ attributeReferenceId: 'C', required: true }] }] });
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const click = (label: string) => {
      [...page.querySelectorAll<HTMLElement>('button')].find((b) => b.getAttribute('aria-label') === label || b.textContent!.trim() === label)!.click();
      fixture.detectChanges();
    };
    const type = (selector: string, value: string) => {
      const input = page.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    return { page, click, type };
  }

  it('shows each detail with its choices and where it is used', () => {
    const { page } = open();
    const card = page.querySelector('.card')!;
    expect(card.textContent).toContain('Navy');
    expect(card.querySelectorAll('.swatch').length).toBe(2);
    expect(card.querySelector('.where')!.textContent).toBe('Men / Shirts');
  });

  it('creates a detail, including choices that were typed but not added', () => {
    const { page, click, type } = open();
    click('Add detail');
    click('Save detail');
    expect(page.textContent).toContain('Add at least one choice.');
    type('#attributeName', 'Fabric');
    type('input[aria-label="New choice"]', 'Cotton, Linen, cotton');
    click('Save detail');
    expect(http.expectOne(API + 'attribute/save').request.body).toEqual({
      name: 'Fabric', multiple: false, sortOrder: 5, activeCode: 'ACTV', referenceId: undefined, version: undefined,
      options: ['Cotton', 'Linen'].map((name) => ({ referenceId: undefined, name, colorHex: null, activeCode: 'ACTV' })),
    });
  });

  it('reorders and retires choices without losing them', () => {
    const { page, click } = open();
    page.querySelector<HTMLElement>('.card')!.click();
    TestBed.tick();
    click('Move White up');
    click('Retire Navy');
    click('Save detail');
    expect(http.expectOne(API + 'attribute/save').request.body).toMatchObject({
      referenceId: 'C', version: 2,
      options: [{ referenceId: 'WHITE', colorHex: '#ffffff', activeCode: 'ACTV' }, { referenceId: 'NAVY', activeCode: 'INACTV' }],
    });
  });

  it('refuses two choices with the same name', () => {
    const { page, click, type } = open();
    page.querySelector<HTMLElement>('.card')!.click();
    TestBed.tick();
    type('input[aria-label="Name of choice 2"]', 'navy');
    click('Save detail');
    http.expectNone(API + 'attribute/save');
    expect(page.textContent).toContain('Another choice has this name.');
  });
});
