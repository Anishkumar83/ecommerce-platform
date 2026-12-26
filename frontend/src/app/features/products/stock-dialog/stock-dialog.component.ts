import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Product } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { STOCK_REASONS } from '../product-labels';

/** Adds or removes units of one product, and shows the result before saving. */
@Component({
  selector: 'app-stock-dialog',
  standalone: true,
  imports: [FormsModule, ModalComponent],
  template: `
    <app-modal [isOpen]="!!product()" title="Change stock" maxWidth="460px" (close)="closed.emit()">
      @if (product(); as p) {
        <form id="stockForm" class="flex flex-col gap-5" (ngSubmit)="save()">
          <div class="form-group">
            <label for="stockReason" class="form-label">What happened to {{ p.name }}?</label>
            <select id="stockReason" name="reason" class="form-control form-select" [ngModel]="reason()" (ngModelChange)="reason.set($event)">
              @for (r of reasons; track r.value) {
                <option [value]="r.value">{{ r.label }}</option>
              }
            </select>
          </div>
          <div class="form-group">
            <label for="stockUnits" class="form-label">{{ sign() ? 'How many units?' : 'How many units are there now?' }}</label>
            <input id="stockUnits" name="units" type="number" step="1" [min]="sign() ? 1 : 0" class="form-control" [class.is-invalid]="after() < 0"
              [ngModel]="units()" (ngModelChange)="units.set($event)" aria-describedby="stockResult" />
          </div>
          <p id="stockResult" class="result" [class.text-danger]="after() < 0" aria-live="polite">
            @if (after() < 0) {
              There are only {{ p.stockQuantity }} in stock.
            } @else {
              <span>{{ p.stockQuantity }}</span><span aria-label="becomes">→</span><b>{{ after() }}</b> in stock
            }
          </p>
          <div class="form-group">
            <label for="stockNote" class="form-label">Note</label>
            <input id="stockNote" name="note" class="form-control" maxlength="500" [ngModel]="note()" (ngModelChange)="note.set($event)" />
            <span class="form-hint">Kept in the stock history.</span>
          </div>
        </form>
      }
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cancel</button>
        <button type="submit" form="stockForm" class="btn btn-primary" [disabled]="saving() || !valid()">Save</button>
      </ng-container>
    </app-modal>
  `,
  styles: [
    `
      .result { display: flex; align-items: baseline; gap: var(--space-2); margin: 0; padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: var(--bg-inset); }
      .result b { font-size: 1.6rem; font-weight: 680; font-stretch: 84%; line-height: 1; }
    `,
  ],
})
export class StockDialogComponent {
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);

  /** The dialog is open while this is set. */
  readonly product = input<Product | null>(null);
  readonly closed = output<void>();
  readonly changed = output<Product>();

  readonly reasons = STOCK_REASONS;
  readonly reason = signal('RECEIVED');
  readonly units = signal<number | null>(null);
  readonly note = signal('');
  readonly saving = signal(false);

  readonly sign = computed(() => STOCK_REASONS.find((r) => r.value === this.reason())!.sign);
  /** A new count is sent as the difference from what was in stock. */
  readonly change = computed(() => {
    const units = this.units();
    if (units === null) return 0;
    return this.sign() ? units * this.sign() : units - (this.product()?.stockQuantity ?? 0);
  });
  readonly after = computed(() => (this.product()?.stockQuantity ?? 0) + this.change());
  readonly valid = computed(
    () => Number.isInteger(this.units()) && this.change() !== 0 && this.after() >= 0 && (!this.sign() || this.units()! > 0),
  );

  constructor() {
    effect(() => {
      if (this.product()) {
        this.reason.set('RECEIVED');
        this.units.set(null);
        this.note.set('');
      }
    });
  }

  save(): void {
    const product = this.product();
    if (!product || !this.valid() || this.saving()) return;
    this.saving.set(true);
    this.productService.adjustStock(product.referenceId, this.change(), this.reason(), this.note().trim()).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.notification.success(`${product.name} now has ${res.data.stockQuantity} in stock`, 'Stock changed');
        this.changed.emit(res.data);
      },
      error: (err) => {
        this.saving.set(false);
        this.notification.error(err?.error?.message || 'The stock could not be changed');
      },
    });
  }
}
