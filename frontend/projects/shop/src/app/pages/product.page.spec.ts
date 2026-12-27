import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DeliveryService } from '../core/delivery.service';
import { ProductPage } from './product.page';

const OLD = { referenceId: 'A', name: 'Poplin shirt', description: null, price: 89, currencyCode: 'INR', categoryReferenceId: 'M-SHIRTS', categoryName: 'Shirts', sellerPartyReferenceId: 'S', sellerName: 'One', inStock: true, onlyLeft: null, maxQuantity: 5, imageReferences: [] };

describe('ProductPage', () => {
  function open(product: object): HTMLElement {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ProductPage], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(ProductPage);
    fixture.componentRef.setInput('id', 'A');
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/v1/shop/products/detail').flush({ data: product });
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('lists the details, each leading to the same filter', () => {
    const page = open({ ...OLD, parentCategoryReferenceId: 'MEN', parentCategoryName: 'Men', details: [
      { attributeReferenceId: 'FABRIC', name: 'Fabric', options: [{ referenceId: 'COTTON', name: 'Cotton', colorHex: null }, { referenceId: 'LINEN', name: 'Linen', colorHex: null }] },
      { attributeReferenceId: 'COLOUR', name: 'Colour', options: [{ referenceId: 'NAVY', name: 'Navy', colorHex: '#112244' }] },
    ] });
    expect([...page.querySelectorAll('th')].map((e) => e.textContent)).toEqual(['Fabric', 'Colour']);
    expect([...page.querySelectorAll('td a')].map((e) => e.getAttribute('href'))).toEqual(['COTTON', 'LINEN', 'NAVY'].map((o) => `/search?category=M-SHIRTS&options=${o}`));
    expect([...page.querySelectorAll('shop-crumbs a')].map((e) => e.textContent)).toEqual(['Everything', 'Men', 'Shirts']);
  });

  it('shows no empty table for a product without details', () => {
    const page = open(OLD);
    expect(page.querySelector('table')).toBeNull();
    expect([...page.querySelectorAll('shop-crumbs a')].map((e) => e.textContent)).toEqual(['Everything', 'Shirts']);
  });

  it('cannot be bought for a PIN code the seller does not serve', () => {
    const page = open(OLD);
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(DeliveryService).pincode.set('600001');
    TestBed.tick();
    http.expectOne('/api/v1/shop/delivery').flush({ data: { pincode: '600001', city: 'Chennai', state: 'Tamil Nadu', undeliverable: ['A'] } });
    TestBed.tick();
    expect(page.querySelector('shop-deliver-to')!.textContent).toContain('Not deliverable to Chennai 600001');
    expect(page.querySelector<HTMLButtonElement>('.add')!.disabled).toBe(true);
  });
});
