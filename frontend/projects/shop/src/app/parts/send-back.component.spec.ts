import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Order } from '../core/models';
import { SendBackComponent } from './send-back.component';

const SHIRT = { productReferenceId: 'SHIRT', productName: 'Shirt', imageReferenceId: null, unitPrice: 20.1, quantity: 3, sizeCode: 'M', returnable: 3 };
const LAMP = { productReferenceId: 'LAMP', productName: 'Lamp', imageReferenceId: null, unitPrice: 5, quantity: 1, sizeCode: null, returnable: 1 };
const GONE = { ...LAMP, productReferenceId: 'SOFA', returnable: 0 };

describe('SendBackComponent', () => {
  function open(lines: object[]) {
    TestBed.configureTestingModule({ imports: [SendBackComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(SendBackComponent);
    fixture.componentRef.setInput('order', { referenceId: 'O1', currencyCode: 'INR', lines } as Order);
    fixture.detectChanges();
    return { form: fixture.componentInstance, http: TestBed.inject(HttpTestingController) };
  }

  it('asks for another size only where there are sizes', () => {
    const { form, http } = open([SHIRT, LAMP, GONE]);
    http.expectOne('/api/v1/shop/products/list').flush({ data: [{ referenceId: 'SHIRT', sizes: [{ sizeCode: 'M', maxQuantity: 1 }, { sizeCode: 'L', maxQuantity: 4 }] }] });
    expect(form.offered().map((l) => l.productReferenceId)).toEqual(['SHIRT']);
    form.choose(form.offered()[0], 2);
    form.reason.set('TOO_SMALL');
    form.send('');
    expect(form.error()).toBe('Choose the new size.');
    form.want(form.offered()[0], 'L');
    form.send(' ');
    expect(http.expectOne('/api/v1/order/mine/return/create').request.body).toEqual({
      orderReferenceId: 'O1', kindCode: 'EXCHANGE', reasonCode: 'TOO_SMALL', note: null, lines: [{ productReferenceId: 'SHIRT', sizeCode: 'M', quantity: 2, newSizeCode: 'L' }],
    });
  });

  it('adds up the money exactly', () => {
    const { form } = open([SHIRT, LAMP, GONE]);
    form.kind.set('RETURN');
    expect(form.offered().length).toBe(2);
    form.choose(form.offered()[0], 3);
    expect(form.worth()).toBe(60.3);
  });

  it('goes straight to money back when nothing has a size', () => {
    const { form } = open([LAMP]);
    expect([form.kind(), form.worth()]).toEqual(['RETURN', 5]);
  });
});
