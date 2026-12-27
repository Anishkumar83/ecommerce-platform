import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AddressFieldsComponent, addressForm, readAddress } from './address-fields.component';

describe('AddressFieldsComponent', () => {
  function open() {
    TestBed.configureTestingModule({ imports: [AddressFieldsComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    const form = TestBed.runInInjectionContext(() => addressForm());
    const fixture = TestBed.createComponent(AddressFieldsComponent);
    fixture.componentRef.setInput('form', form);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const type = (pincode: string) => {
      const box = page.querySelector<HTMLInputElement>('#postalCode')!;
      box.value = pincode;
      box.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    return { form, fixture, page, type, http: TestBed.inject(HttpTestingController) };
  }

  it('fills in city and state once the PIN code is complete', () => {
    const { form, fixture, page, type, http } = open();
    type('56003');
    http.expectNone('/api/v1/shop/pincode');
    type('560034');
    http.expectOne('/api/v1/shop/pincode').flush({ data: { pincode: '560034', city: 'Bengaluru', state: 'Karnataka', areas: ['Koramangala'] } });
    fixture.detectChanges();
    expect(readAddress(form)).toMatchObject({ city: 'Bengaluru', state: 'Karnataka', countryCode: 'IN' });
    expect(page.querySelector<HTMLOptionElement>('#areas option')!.value).toBe('Koramangala');
  });

  it('refuses a PIN code that does not exist, but not one that could not be checked', () => {
    const { form, fixture, page, type, http } = open();
    type('999999');
    http.expectOne('/api/v1/shop/pincode').flush({}, { status: 404, statusText: 'Not found' });
    fixture.detectChanges();
    expect(page.textContent).toContain('does not exist');
    expect(form.controls.postalCode.valid).toBe(false);
    type('560034');
    http.expectOne('/api/v1/shop/pincode').flush({}, { status: 502, statusText: 'Down' });
    expect(form.controls.postalCode.valid).toBe(true);
  });

  it('takes Indian mobile numbers only', () => {
    const phone = open().form.controls.phone;
    for (const good of ['9876543210', '+91 98765 43210', '098765-43210']) { phone.setValue(good); expect(phone.valid).toBe(true); }
    for (const bad of ['555', '+1 212 555 0110', '1234567890']) { phone.setValue(bad); expect(phone.valid).toBe(false); }
  });
});
