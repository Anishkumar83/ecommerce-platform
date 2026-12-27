import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AddressBookComponent } from './address-book.component';

const entry = (id: string, line1: string, preferred: boolean) => ({
  referenceId: id, version: 3, preferred, address: { recipientName: 'Ann Lee', line1, line2: null, postalCode: '560034', city: 'Bengaluru', state: 'Karnataka', countryCode: 'IN', phone: '98765 43210' },
});
const HOME = entry('ADR1', 'Elm 1', true);
const WORK = entry('ADR2', 'Oak 2', false);
const LIST = '/api/v1/order/mine/address/list';
const SAVE = '/api/v1/order/mine/address/save';

describe('AddressBookComponent', () => {
  function open() {
    TestBed.configureTestingModule({ imports: [AddressBookComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(AddressBookComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(LIST).flush({ data: [HOME, WORK] });
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const press = (words: string, nth = 0) => {
      [...page.querySelectorAll('button')].filter((b) => b.textContent!.trim() === words)[nth].click();
      fixture.detectChanges();
    };
    return { fixture, http, page, press, book: fixture.componentInstance };
  }

  it('changes an address, based on the version that was shown', () => {
    const { fixture, http, page, press, book } = open();
    expect(page.textContent).toContain('Karnataka');
    press('Change', 1);
    book.form.patchValue({ line1: 'Oak 22' });
    press('Save address');
    const save = http.expectOne(SAVE);
    expect(save.request.body).toMatchObject({ referenceId: 'ADR2', version: 3, preferred: false, address: { line1: 'Oak 22', city: 'Bengaluru' } });
    save.flush({ data: [HOME, entry('ADR2', 'Oak 22', false)] });
    fixture.detectChanges();
    expect(page.querySelector('form')).toBeNull();
    expect(page.textContent).toContain('Oak 22');
  });

  it('starts a new address empty and saves nothing incomplete', () => {
    const { http, press, book } = open();
    press('Change');
    press('Cancel');
    press('Add an address');
    expect(book.form.value.line1).toBe('');
    press('Save address');
    http.expectNone(SAVE);
  });

  it('asks before removing', () => {
    const { http, press } = open();
    press('Remove');
    http.expectNone('/api/v1/order/mine/address/delete');
    press('Yes, remove');
    expect(http.expectOne('/api/v1/order/mine/address/delete').request.body).toEqual({ referenceId: 'ADR1' });
  });

  it('shows the latest when the address was changed elsewhere', () => {
    const { fixture, http, page, press } = open();
    press('Use first');
    http.expectOne(SAVE).flush({}, { status: 409, statusText: 'Conflict' });
    http.expectOne(LIST).flush({ data: [entry('ADR2', 'Pine 3', true)] });
    fixture.detectChanges();
    expect(page.textContent).toContain('changed somewhere else');
    expect(page.textContent).toContain('Pine 3');
  });
});
