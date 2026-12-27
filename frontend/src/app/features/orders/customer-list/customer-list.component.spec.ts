import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CustomerListComponent } from './customer-list.component';

describe('CustomerListComponent', () => {
  function open() {
    TestBed.configureTestingModule({ imports: [CustomerListComponent], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(CustomerListComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/order/customer/search').flush({ data: [] });
    const users = http.expectOne('/api/v1/users/search');
    expect(users.request.body.roleCode).toBe('CUSTOMER');
    users.flush({ data: { items: [{ referenceId: 'U1', email: 'ann@example.com', statusCode: 'ACTIVE' }, { referenceId: 'U2', email: 'new@example.com', statusCode: 'ACTIVE' }], totalElements: 2, totalPages: 1 } });
    const text = () => {
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).textContent!;
    };
    return { summary: http.expectOne('/api/v1/order/customer/summary'), text };
  }

  it('shows everybody, also those who never ordered', () => {
    const { summary, text } = open();
    expect(summary.request.body.userReferenceIds).toEqual(['U1', 'U2']);
    summary.flush({ data: [{ userReferenceId: 'U1', name: 'Ann Lee', orders: 3, returns: 1, spent: [{ currencyCode: 'USD', amount: 120 }], lastOrderAt: '2026-12-01T10:00:00Z' }] });
    expect(text()).toContain('Ann Lee');
    expect(text()).toContain('$120.00');
    expect(text()).toContain('new@example.com');
    expect(text()).toContain('No orders yet');
  });

  it('still lists the accounts when the orders cannot be read', () => {
    const { summary, text } = open();
    summary.flush(null, { status: 502, statusText: 'Bad gateway' });
    expect(text()).toContain('ann@example.com');
  });
});
