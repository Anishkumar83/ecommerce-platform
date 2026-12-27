import { Component, inject, input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { COUNTRIES, homeCountry } from '../core/countries';
import { Address } from '../core/models';

const text = (max: number) => ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(max)]] as [string, any[]];

/** Call it where `inject` works. */
export const addressForm = () =>
  inject(FormBuilder).nonNullable.group({
    recipientName: text(150), line1: text(200), line2: '', postalCode: text(20), city: text(100), state: '', phone: text(40), countryCode: homeCountry(),
  });
export type AddressForm = ReturnType<typeof addressForm>;

export function readAddress(form: AddressForm): Address {
  const { line2, state, ...rest } = form.getRawValue();
  return { ...rest, line2: line2.trim() || null, state: state.trim() || null };
}

export const fillAddress = (form: AddressForm, a: Address): void => form.reset({ ...a, line2: a.line2 ?? '', state: a.state ?? '' });

/** Shows what is missing and goes to the first of it. */
export function showMissing(form: AddressForm): void {
  form.markAllAsTouched();
  setTimeout(() => document.querySelector<HTMLElement>('.is-invalid')?.focus());
}

@Component({
  selector: 'shop-address-fields',
  imports: [ReactiveFormsModule],
  template: `
    <div class="fields" [formGroup]="form()">
      @for (f of fields; track f.key) {
        <div class="form-group" [class.wide]="f.wide">
          <label class="form-label" [for]="f.key">{{ f.label }}@if (f.error) {<span class="required" aria-hidden="true">*</span>}</label>
          <input class="form-control" [id]="f.key" [formControlName]="f.key" [type]="f.type ?? 'text'" [attr.autocomplete]="f.auto" [attr.maxlength]="f.max" [attr.aria-required]="!!f.error" [class.is-invalid]="wrong(f.key)" [attr.aria-invalid]="wrong(f.key)" [attr.aria-describedby]="wrong(f.key) ? f.key + '-error' : null" />
          @if (wrong(f.key)) { <span class="form-error" [id]="f.key + '-error'">{{ f.error }}</span> }
        </div>
      }
      <div class="form-group wide">
        <label class="form-label" for="countryCode">Country</label>
        <select class="form-control form-select" id="countryCode" formControlName="countryCode" autocomplete="country">
          @for (country of countries; track country.code) { <option [value]="country.code">{{ country.name }}</option> }
        </select>
      </div>
    </div>
  `,
  styles: [`
    .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
    .wide { grid-column: 1 / -1; }
    .required { color: var(--color-danger); margin-left: 2px; }
    .form-error { animation: tell 360ms var(--swift); }
    @keyframes tell { from { opacity: 0; transform: translateX(-10px); } }
    @media (max-width: 480px) { .fields > * { grid-column: 1 / -1; } }
  `],
})
export class AddressFieldsComponent {
  readonly form = input.required<AddressForm>();
  readonly countries = COUNTRIES;
  readonly fields = [
    { key: 'recipientName', label: 'Full name', auto: 'name', max: 150, wide: true, error: 'Enter the name of the person receiving it' },
    { key: 'line1', label: 'Street and number', auto: 'address-line1', max: 200, wide: true, error: 'Enter the street and number' },
    { key: 'line2', label: 'Apartment, floor or company', auto: 'address-line2', max: 200, wide: true, error: '' },
    { key: 'postalCode', label: 'Postal code', auto: 'postal-code', max: 20, wide: false, error: 'Enter the postal code' },
    { key: 'city', label: 'City', auto: 'address-level2', max: 100, wide: false, error: 'Enter the city' },
    { key: 'state', label: 'State or region', auto: 'address-level1', max: 100, wide: false, error: '' },
    { key: 'phone', label: 'Phone', auto: 'tel', type: 'tel', max: 40, wide: false, error: 'Enter a phone number for the delivery' },
  ];

  wrong(key: string): boolean {
    const field = this.form().get(key)!;
    return field.invalid && field.touched;
  }
}
