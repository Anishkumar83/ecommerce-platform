import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PINCODE, STATES } from '../../../../../src/app/shared/india';
import { Address } from '../core/models';
import { ShopService } from '../core/shop.service';

const text = (max: number) => ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(max)]] as [string, any[]];
const like = (pattern: RegExp) => ['', [Validators.required, Validators.pattern(pattern)]] as [string, any[]];

/** Call it where `inject` works. */
export const addressForm = () =>
  inject(FormBuilder).nonNullable.group({
    recipientName: text(150), phone: like(/^\s*((\+91|0)[ -]?)?[6-9]\d{4}[ -]?\d{5}\s*$/), postalCode: like(PINCODE),
    line1: text(200), line2: '', city: text(100), state: ['', Validators.required],
  });
export type AddressForm = ReturnType<typeof addressForm>;

export function readAddress(form: AddressForm): Address {
  const { line2, ...rest } = form.getRawValue();
  return { ...rest, line2: line2.trim() || null, countryCode: 'IN' };
}

export function fillAddress(form: AddressForm, a: Omit<Address, 'countryCode'>): void {
  const { recipientName, phone, postalCode, line1, line2, city, state } = a;
  form.reset({ recipientName, phone, postalCode, line1, line2: line2 ?? '', city, state: state ?? '' });
}

/** Shows what is missing and goes to the first of it. */
export function showMissing(form: AddressForm): void {
  form.markAllAsTouched();
  setTimeout(() => document.querySelector<HTMLElement>('.is-invalid')?.focus());
}

/** The PIN code fills in city and state, and suggests areas. */
@Component({
  selector: 'shop-address-fields',
  imports: [ReactiveFormsModule],
  template: `
    <div class="fields" [formGroup]="form()">
      @for (f of fields; track f.key) {
        <div class="form-group" [class.wide]="f.wide">
          <label class="form-label" [for]="f.key">{{ f.label }}@if (f.error) {<span class="required" aria-hidden="true">*</span>}</label>
          <input class="form-control" [id]="f.key" [formControlName]="f.key" [type]="f.type ?? 'text'" [attr.inputmode]="f.mode" [attr.autocomplete]="f.auto" [attr.maxlength]="f.max" [attr.list]="f.key === 'line2' && areas().length ? 'areas' : null" [attr.aria-required]="!!f.error" [class.is-invalid]="wrong(f.key)" [attr.aria-invalid]="wrong(f.key)" [attr.aria-describedby]="wrong(f.key) ? f.key + '-error' : null" (input)="f.key === 'postalCode' && look()" />
          @if (wrong(f.key)) { <span class="form-error" [id]="f.key + '-error'">{{ f.key === 'postalCode' && unknown() ? 'This PIN code does not exist' : f.error }}</span> }
          @else if (f.key === 'postalCode') { <span class="form-hint" aria-live="polite">{{ note() }}</span> }
        </div>
      }
      <datalist id="areas">@for (area of areas(); track area) { <option [value]="area"></option> }</datalist>
      <div class="form-group">
        <label class="form-label" for="state">State<span class="required" aria-hidden="true">*</span></label>
        <select class="form-control form-select" id="state" formControlName="state" autocomplete="address-level1" [class.is-invalid]="wrong('state')" [attr.aria-invalid]="wrong('state')">
          <option value="" disabled>Choose</option>
          @for (state of states; track state) { <option [value]="state">{{ state }}</option> }
        </select>
        @if (wrong('state')) { <span class="form-error">Choose the state</span> }
      </div>
    </div>
  `,
  styles: [`
    .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
    .wide { grid-column: 1 / -1; }
    .required { color: var(--color-danger); margin-left: 2px; }
    .form-hint:empty { display: none; }
    .form-error { animation: tell 360ms var(--swift); }
    @keyframes tell { from { opacity: 0; transform: translateX(-10px); } }
    @media (max-width: 480px) { .fields > * { grid-column: 1 / -1; } }
  `],
})
export class AddressFieldsComponent {
  private readonly shop = inject(ShopService);
  readonly form = input.required<AddressForm>();
  readonly states = STATES;
  readonly areas = signal<string[]>([]);
  readonly note = signal('');
  readonly fields = [
    { key: 'recipientName', label: 'Full name', auto: 'name', max: 150, wide: true, error: 'Enter the name of the person receiving it' },
    { key: 'phone', label: 'Mobile number', auto: 'tel', type: 'tel', max: 20, wide: false, error: 'Enter a mobile number with 10 digits' },
    { key: 'postalCode', label: 'PIN code', auto: 'postal-code', mode: 'numeric', max: 6, wide: false, error: 'Enter the 6 digits of the PIN code' },
    { key: 'line1', label: 'Flat, house number, building', auto: 'address-line1', max: 200, wide: true, error: 'Enter the flat or house number' },
    { key: 'line2', label: 'Area, street, landmark', auto: 'address-line2', max: 200, wide: true, error: '' },
    { key: 'city', label: 'City', auto: 'address-level2', max: 100, wide: false, error: 'Enter the city' },
  ];

  wrong(key: string): boolean {
    const field = this.form().get(key)!;
    return field.invalid && field.touched;
  }

  unknown(): boolean {
    return this.form().controls.postalCode.hasError('unknown');
  }

  /** Only after typing, so that opening a saved address changes nothing in it. */
  look(): void {
    const form = this.form();
    const field = form.controls.postalCode;
    const pincode = field.value;
    this.areas.set([]);
    this.note.set('');
    if (field.invalid) return;
    this.note.set('Looking it up');
    this.shop.pincode(pincode).subscribe({
      next: (place) => {
        if (field.value !== pincode) return;
        form.patchValue({ city: place.city, state: place.state });
        this.areas.set(place.areas);
        this.note.set('');
      },
      error: (err) => {
        if (field.value !== pincode) return;
        this.note.set(err.status === 404 ? '' : 'City and state could not be looked up. Please fill them in.');
        if (err.status === 404) {
          field.setErrors({ unknown: true });
          field.markAsTouched();
        }
      },
    });
  }
}
