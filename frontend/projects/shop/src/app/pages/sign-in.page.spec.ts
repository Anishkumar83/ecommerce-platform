import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AccountService } from '../core/account.service';
import { SignInPage } from './sign-in.page';

describe('SignInPage', () => {
  function open() {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [SignInPage], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const page = TestBed.createComponent(SignInPage).componentInstance;
    const go = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    page.switchTo(true);
    page.form.setValue({ email: 'ann@example.com', password: 'Shopper@123' });
    page.submit();
    http.expectOne('/api/v1/auth/register').flush({ data: null });
    return { http, page, go };
  }
  const typed = () => new Event('input');

  it('creates the account only with the code from the email', () => {
    const { http, page, go } = open();
    expect(page.sent()).toBe('ann@example.com');
    expect(TestBed.inject(AccountService).signedIn()).toBe(false);
    page.typed(typed(), '12345');
    http.expectNone('/api/v1/auth/register/confirm');
    page.typed(typed(), '123456');
    const confirm = http.expectOne('/api/v1/auth/register/confirm');
    expect(confirm.request.body).toEqual({ email: 'ann@example.com', code: '123456' });
    confirm.flush({ data: { accessToken: 'a', refreshToken: 'r', user: { email: 'ann@example.com', roles: ['CUSTOMER'] } } });
    expect(go).toHaveBeenCalledWith('/', { replaceUrl: true });
  });

  it('says why a code was refused, and sends a new one', () => {
    const { http, page } = open();
    page.typed(typed(), '000000');
    http.expectOne('/api/v1/auth/register/confirm').flush({ message: 'This code is not right. Check the email and try again.' }, { status: 400, statusText: 'Bad request' });
    expect(page.error()).toContain('not right');
    page.resend();
    http.expectOne('/api/v1/auth/register').flush({ message: 'Too many attempts. Try again in 40 minutes.' }, { status: 429, statusText: 'Too many requests' });
    expect(page.error()).toContain('40 minutes');
  });
});
