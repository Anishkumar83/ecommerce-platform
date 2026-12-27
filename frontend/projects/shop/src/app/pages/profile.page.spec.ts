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
    http.expectOne('/api/v1/order/mine/address/list').flush({ data: [] });
    fixture.detectChanges();
    return { fixture, http, page: fixture.nativeElement as HTMLElement };
  }
  afterEach(() => localStorage.clear());

  it('shows who is signed in and their orders', () => {
    const { page } = open([{ referenceId: 'ORD1', statusCode: 'SHIPPED', totalAmount: 5, currencyCode: 'USD', createdAt: '2026-12-01T10:00:00Z', lines: [{ productName: 'Lamp', imageReferenceId: null }] }]);
    expect(page.querySelector('header')!.textContent).toContain('ann@example.com');
    expect(page.querySelector('li a')!.getAttribute('href')).toBe('/orders/ORD1');
  });

  it('mails a link for a new password', () => {
    const { page, http, fixture } = open([]);
    page.querySelector<HTMLElement>('aside .btn')!.click();
    const mail = http.expectOne('/api/v1/auth/forgot-password');
    expect(mail.request.body).toEqual({ usernameOrEmail: 'ann@example.com' });
    mail.flush({ data: null });
    fixture.detectChanges();
    expect(page.textContent).toContain('Check your email');
  });
});
