import { Component, effect, ElementRef, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { PINCODE } from '../../../../../src/app/shared/india';
import { DeliveryService } from '../core/delivery.service';
import { DeliveryAnswer } from '../core/models';
import { ShopService } from '../core/shop.service';

/** Says whether a product goes to the customer's PIN code. */
@Component({
  selector: 'shop-deliver-to',
  template: `
    @if (answer() && !typing()) {
      @let to = answer()!;
      <p aria-live="polite" [class.gone]="refused()">
        <i aria-hidden="true"></i>
        @if (refused()) { <span><b>Not deliverable to {{ to.city }} {{ to.pincode }}.</b> {{ seller() }} does not send things there.</span> } @else { <span>Delivered to <b>{{ to.city }} {{ to.pincode }}</b></span> }
        <button type="button" class="link" (click)="change()">Change</button>
      </p>
    } @else {
      <form (submit)="$event.preventDefault(); check(box.value)" novalidate>
        <label for="deliver-to">Can it be delivered to you?</label>
        <span><input #box id="deliver-to" class="form-control" inputmode="numeric" autocomplete="postal-code" maxlength="6" placeholder="PIN code" [value]="delivery.pincode()" [attr.aria-invalid]="!!error()" aria-describedby="deliver-to-error" /><button type="submit" class="btn btn-secondary" [disabled]="asking()">{{ asking() ? 'Checking' : 'Check' }}</button></span>
        <span id="deliver-to-error" class="form-error" aria-live="polite">{{ error() }}</span>
      </form>
    }
  `,
  styles: [`
    :host { display: block; width: 100%; padding-block: var(--space-3); border-block: 1px solid var(--border-subtle); }
    p { display: flex; align-items: baseline; gap: var(--space-2); max-width: none; } p span { flex: 1; } p b { font-weight: 600; }
    i { width: 8px; height: 8px; flex: none; border-radius: 50%; background: var(--color-success); } .gone i { background: currentColor; }
    form { display: grid; gap: var(--space-2); } form > span:first-of-type { display: flex; gap: var(--space-2); } input { max-width: 140px; } .form-error:empty { display: none; }
  `],
})
export class DeliverToComponent {
  private readonly shop = inject(ShopService);
  readonly delivery = inject(DeliveryService);
  readonly product = input.required<string>();
  readonly seller = input.required<string>();
  /** True once it is certain that the product does not go there. */
  readonly refusedChange = output<boolean>();
  readonly answer = signal<DeliveryAnswer | null>(null);
  readonly typing = signal(false);
  readonly error = signal('');
  readonly refused = signal(false);
  readonly asking = signal(false);
  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');

  constructor() {
    this.delivery.startWithAddress();
    effect((onCleanup) => {
      const [pincode, product] = [this.delivery.pincode(), this.product()];
      untracked(() => this.tell(null));
      untracked(() => this.asking.set(!!pincode));
      if (!pincode) return;
      const asking = this.shop.delivery(pincode, [product]).subscribe({
        next: (answer) => this.tell(answer),
        error: (err) => {
          this.asking.set(false);
          this.error.set(err.status === 404 ? 'This PIN code does not exist.' : 'This could not be checked. Try again.');
          if (err.status === 404) this.typing.set(true);
        },
      });
      onCleanup(() => asking.unsubscribe());
    });
  }

  change(): void {
    this.typing.set(true);
    setTimeout(() => this.box()?.nativeElement.select());
  }

  check(typed: string): void {
    const pincode = typed.trim();
    this.error.set('');
    if (!PINCODE.test(pincode)) {
      this.error.set('A PIN code has 6 digits.');
      return;
    }
    this.typing.set(false);
    // Checking the same one again has to ask again.
    if (pincode === this.delivery.pincode() && !this.answer()) this.delivery.pincode.set('');
    setTimeout(() => this.delivery.pincode.set(pincode));
  }

  private tell(answer: DeliveryAnswer | null): void {
    this.answer.set(answer);
    if (answer) {
      this.error.set('');
      this.asking.set(false);
    }
    this.refused.set(!!answer?.undeliverable.length);
    this.refusedChange.emit(this.refused());
  }
}
