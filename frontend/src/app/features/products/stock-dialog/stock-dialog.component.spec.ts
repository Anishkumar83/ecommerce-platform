import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Product } from '../../../core/models/product.models';
import { StockDialogComponent } from './stock-dialog.component';

describe('StockDialogComponent', () => {
  function open(stockQuantity: number) {
    TestBed.configureTestingModule({ imports: [StockDialogComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(StockDialogComponent);
    fixture.componentRef.setInput('product', { referenceId: 'P1', name: 'Speaker', stockQuantity } as Product);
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
});
