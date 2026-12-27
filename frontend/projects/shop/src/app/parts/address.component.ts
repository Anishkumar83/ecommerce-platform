import { Component, input } from '@angular/core';
import { countryName } from '../core/countries';
import { Address } from '../core/models';

@Component({
  selector: 'shop-address',
  template: `@let a = address();<b>{{ a.recipientName }}</b><br />{{ a.line1 }}<br />@if (a.line2) { {{ a.line2 }}<br /> }{{ a.postalCode }} {{ a.city }}@if (a.state) {, {{ a.state }}}<br />{{ country(a.countryCode) }}<br />{{ a.phone }}`,
  styles: [`:host { display: block; line-height: 1.55; overflow-wrap: anywhere; color: var(--text-secondary); } b { color: var(--text-primary); font-weight: 600; }`],
})
export class AddressComponent {
  readonly address = input.required<Address>();
  readonly country = countryName;
}
