import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Product } from '../../../core/models/product.models';
import { StockDialogComponent } from './stock-dialog.component';

describe('StockDialogComponent', () => {
  function open(stockQuantity: number, sizes?: Product['sizes']) {
    TestBed.configureTestingModule({ imports: [StockDialogComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(StockDialogComponent);
    fixture.componentRef.setInput('product', { referenceId: 'P1', name: 'Speaker', stockQuantity, sizes } as Product);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('removes units when the reason takes stock away', () => {
    const dialog = open(10);
    dialog.reason.set('DAMAGED');
    dialog.units.set(3);
    expect(dialog.after()).toBe(7);
    dialog.save();
    const request = TestBed.inject(HttpTestingController).expectOne('/api/v1/product/stock/adjust');
    expect(request.request.body).toMatchObject({ referenceId: 'P1', quantityChange: -3, reasonCode: 'DAMAGED' });
  });

  it('sends a new count as the difference', () => {
    const dialog = open(10);
    dialog.reason.set('CORRECTION');
    dialog.units.set(4);
    expect(dialog.change()).toBe(-6);
    dialog.units.set(10);
    expect(dialog.valid()).toBe(false);
  });

  it('refuses to go below zero, and negative or partial units', () => {
    const dialog = open(2);
    dialog.reason.set('SOLD');
    for (const units of [3, -1, 1.5, 0, null]) {
      dialog.units.set(units);
      expect(dialog.valid()).toBe(false);
    }
  });

  it('changes several sizes in one go, one after the other', () => {
    const dialog = open(5, [{ sizeCode: 'S', stockQuantity: 1 }, { sizeCode: 'M', stockQuantity: 4 }, { sizeCode: 'L', stockQuantity: 0 }]);
    const http = TestBed.inject(HttpTestingController);
    expect(dialog.valid()).toBe(false);
    dialog.setUnits('M', 2);
    dialog.setUnits('L', 6);
    expect(dialog.after()).toBe(13);
    dialog.save();
    const first = http.expectOne('/api/v1/product/stock/adjust');
    expect(first.request.body).toMatchObject({ sizeCode: 'M', quantityChange: 2 });
    first.flush({ data: { stockQuantity: 7 } });
    expect(http.expectOne('/api/v1/product/stock/adjust').request.body).toMatchObject({ sizeCode: 'L', quantityChange: 6 });
  });

  it('refuses more than one size has, even if the others have enough', () => {
    const dialog = open(5, [{ sizeCode: 'S', stockQuantity: 1 }, { sizeCode: 'M', stockQuantity: 4 }]);
    dialog.reason.set('DAMAGED');
    dialog.setUnits('S', 2);
    expect(dialog.valid()).toBe(false);
  });
});
