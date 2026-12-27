import { effect, inject, Injectable, signal } from '@angular/core';
import { PINCODE } from '../../../../../src/app/shared/india';
import { AccountService } from './account.service';
import { ShopService } from './shop.service';

const KEY = 'shop.pincode';

/** The PIN code things should go to: the last one checked, or the one of the address chosen at checkout. */
@Injectable({ providedIn: 'root' })
export class DeliveryService {
  private readonly shop = inject(ShopService);
  private readonly account = inject(AccountService);
  /** Empty until it is known. */
  readonly pincode = signal(read());

  constructor() {
    effect(() => localStorage.setItem(KEY, this.pincode()));
  }

  /** Customers with a saved address need not type anything. */
  startWithAddress(): void {
    if (this.pincode() || !this.account.signedIn()) return;
    this.shop.addresses().subscribe({
      next: ([first]) => first && !this.pincode() && this.pincode.set(first.address.postalCode),
      error: () => undefined, // They can type it.
    });
  }
}

function read(): string {
  const known = localStorage.getItem(KEY) ?? '';
  return PINCODE.test(known) ? known : '';
}
