import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProfilePage } from './profile.page';

describe('ProfilePage', () => {
  function open(items: object[]) {
    localStorage.setItem('shop.session', JSON.stringify({ accessToken: 'a', refreshToken: 'r', email: 'ann@example.com' }));
    TestBed.configureTestingModule({ imports: [ProfilePage], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(ProfilePage);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/order/mine').flush({ data: { items, totalElements: items.length, totalPages: 1 } });
    fixture.detectChanges();
    return { fixture, http, page: fixture.nativeElement as HTMLElement };
  }
  afterEach(() => localStorage.clear());

  it('shows who is signed in, their orders and where the last one went', () => {
    const address = { recipientName: 'Ann Lee', line1: 'Elm 1', line2: null, postalCode: '1000', city: 'Bern', state: null, countryCode: 'CH', phone: '1' };
    const { page } = open([{ referenceId: 'ORD1', statusCode: 'SHIPPED', totalAmount: 5, currencyCode: 'USD', createdAt: '2026-12-01T10:00:00Z', address, lines: [{ productName: 'Lamp', imageReferenceId: null }] }]);
    expect(page.querySelector('header')!.textContent).toContain('ann@example.com');
    expect(page.querySelector('li a')!.getAttribute('href')).toBe('/orders/ORD1');
    expect(page.querySelector('address')!.textContent).toContain('Switzerland');
  });

  it('has no address before the first order, and mails a link for a new password', () => {
    const { page, http, fixture } = open([]);
    expect(page.querySelector('address')).toBeNull();
    page.querySelector<HTMLElement>('aside .btn')!.click();
    const mail = http.expectOne('/api/v1/auth/forgot-password');
    expect(mail.request.body).toEqual({ usernameOrEmail: 'ann@example.com' });
    mail.flush({ data: null });
    fixture.detectChanges();
    expect(page.textContent).toContain('Check your email');
  });
});
