import { registerLocaleData } from '@angular/common';
import enIn from '@angular/common/locales/en-IN';
import { LOCALE_ID, Provider } from '@angular/core';

/** Numbers the Indian way: ₹1,23,249. */
export function provideIndia(): Provider {
  registerLocaleData(enIn);
  return { provide: LOCALE_ID, useValue: 'en-IN' };
}

export const PINCODE = /^[1-9]\d{5}$/;

/** Spelled as on the server. */
export const STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];
