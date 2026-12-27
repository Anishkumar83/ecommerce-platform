import { Component, ElementRef, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { problem, SavedAddress } from '../core/models';
import { ShopService } from '../core/shop.service';
import { AddressComponent } from './address.component';
import { AddressFieldsComponent, addressForm, fillAddress, readAddress, showMissing } from './address-fields.component';

/** Where the customer has things sent: add, change, remove, and choose the one checkout starts with. */
@Component({
  selector: 'shop-address-book',
  imports: [AddressComponent, AddressFieldsComponent],
  template: `
    <div class="section-head">
      <h2 id="book" tabindex="-1">Delivery addresses</h2>
      @if (book() && !editing() && book()!.length < most) { <button type="button" class="link" (click)="edit('new')">Add an address</button> }
    </div>
    <div aria-live="polite">@if (error()) { <p class="notice notice-danger">{{ error() }}</p> }</div>
    @if (editing(); as what) {
      <form (submit)="$event.preventDefault(); save()" novalidate>
        <h3>{{ what === 'new' ? 'New address' : 'Change address' }}</h3>
        <shop-address-fields [form]="form" />
        <div class="actions">
          <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Saving' : 'Save address' }}</button>
          <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="close()">Cancel</button>
        </div>
      </form>
    } @else if (failed()) {
      <p>Your addresses did not load. <button type="button" class="link" (click)="load()">Try again</button></p>
    } @else if (book(); as all) {
      <ul>
        @for (entry of all; track entry.referenceId) {
          <li [class.preferred]="entry.preferred">
            <shop-address [address]="entry.address" />
            @if (entry.preferred) { <small>Checkout starts with this one</small> }
            @if (removing() === entry.referenceId) {
              <div class="actions"><span>Remove it?</span><button type="button" class="link gone" [disabled]="busy()" (click)="remove(entry)">Yes, remove</button><button type="button" class="link" (click)="removing.set(null)">Keep</button></div>
            } @else {
              <div class="actions">
                <button type="button" class="link" [attr.aria-label]="'Change the address ' + entry.address.line1" (click)="edit(entry)">Change</button>
                <button type="button" class="link" [attr.aria-label]="'Remove the address ' + entry.address.line1" (click)="removing.set(entry.referenceId)">Remove</button>
                @if (!entry.preferred) { <button type="button" class="link" [disabled]="busy()" [attr.aria-label]="'Start checkout with ' + entry.address.line1" (click)="prefer(entry)">Use first</button> }
              </div>
            }
          </li>
        } @empty { <li class="none">No address yet. Add one here, or keep the one you type at checkout.</li> }
      </ul>
    } @else {
      <div class="skeleton-box" aria-busy="true"></div>
    }
  `,
  styles: [`
    :host { display: block; margin-top: var(--space-8); }
    h2:focus { outline: none; }
    h3 { font: 600 var(--font-size-md) var(--font-family); letter-spacing: 0; margin-bottom: var(--space-4); }
    ul { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: var(--space-3); }
    li { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-4); border: 1px solid var(--border-default); }
    li.preferred { border-color: var(--color-primary); }
    li.none { grid-column: 1 / -1; border: 0; padding-inline: 0; color: var(--text-secondary); }
    small { color: var(--color-primary); font-size: var(--font-size-sm); }
    .actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2) var(--space-4); margin-top: auto; }
    form { padding: var(--space-5); background: var(--bg-inset); } form .actions { margin-top: var(--space-5); }
    .skeleton-box { height: 150px; }
  `],
})
export class AddressBookComponent {
  private readonly shop = inject(ShopService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** As many as the server keeps. */
  readonly most = 10;
  readonly form = addressForm();
  private readonly blank = this.form.getRawValue();
  readonly book = signal<SavedAddress[] | null>(null);
  readonly failed = signal(false);
  readonly editing = signal<SavedAddress | 'new' | null>(null);
  readonly removing = signal<string | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');

  constructor() {
    this.load();
  }

  load(): void {
    this.failed.set(false);
    this.shop.addresses().subscribe({ next: (book) => this.book.set(book), error: () => this.failed.set(true) });
  }

  edit(what: SavedAddress | 'new'): void {
    this.error.set('');
    this.removing.set(null);
    fillAddress(this.form, what === 'new' ? this.blank : what.address);
    this.editing.set(what);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('input')?.focus());
  }

  close(): void {
    this.editing.set(null);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('h2')?.focus());
  }

  save(): void {
    if (this.busy()) return;
    if (this.form.invalid) return showMissing(this.form);
    const what = this.editing();
    const known = what === 'new' || !what ? undefined : what;
    this.change(this.shop.saveAddress(readAddress(this.form), false, known), !!known);
  }

  prefer(entry: SavedAddress): void {
    this.change(this.shop.saveAddress(entry.address, true, entry), true);
  }

  remove(entry: SavedAddress): void {
    this.change(this.shop.removeAddress(entry.referenceId), true);
  }

  private change(request: Observable<SavedAddress[]>, known: boolean): void {
    this.busy.set(true);
    this.error.set('');
    request.subscribe({
      next: (book) => {
        this.busy.set(false);
        this.removing.set(null);
        this.book.set(book);
        this.close();
      },
      error: (err) => {
        this.busy.set(false);
        if (known && (err.status === 404 || err.status === 409)) {
          // Changed or removed in another window: show how it is now.
          this.editing.set(null);
          this.removing.set(null);
          this.load();
          this.error.set('This address was changed somewhere else in the meantime. Here is how it looks now.');
        } else {
          this.error.set(problem(err, 'That did not work. Try again.'));
        }
      },
    });
  }
}
