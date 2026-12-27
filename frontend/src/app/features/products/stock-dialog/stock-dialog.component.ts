import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { concat, last } from 'rxjs';
import { Product } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { sizeLabel, STOCK_REASONS } from '../product-labels';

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
          @if (rows().length) {
            <fieldset class="form-group">
              <legend class="form-label">{{ sign() ? 'How many units of each size?' : 'How many units of each size are there now?' }}</legend>
              <div class="sizes">
                @for (row of rows(); track row.sizeCode) {
                  <label [class.changed]="row.change" [class.wrong]="row.after < 0">
                    <b>{{ label(row.sizeCode) }}</b>
                    <input type="number" step="1" [min]="sign() ? 1 : 0" class="form-control" [name]="'size-' + row.sizeCode" [attr.aria-label]="'Units in ' + label(row.sizeCode)" [ngModel]="bySize()[row.sizeCode]" (ngModelChange)="setUnits(row.sizeCode, $event)" />
                    <span>{{ row.now }}@if (row.change) { → <b>{{ row.after }}</b> }</span>
                  </label>
                }
              </div>
            </fieldset>
            <p class="result" [class.text-danger]="after() < 0 || short()" aria-live="polite">
              @if (short(); as s) {
                There are only {{ s.now }} in {{ label(s.sizeCode) }}.
              } @else {
                <span>{{ p.stockQuantity }}</span><span aria-label="becomes">→</span><b>{{ after() }}</b> in stock
              }
            </p>
          } @else {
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
          }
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
      fieldset { margin: 0; padding: 0; border: 0; } legend { padding: 0; }
      .sizes { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: var(--space-3); margin-top: var(--space-2); }
      .sizes label { display: grid; gap: 4px; padding: var(--space-2); border: 1px solid var(--border-default); border-radius: var(--radius-md); text-align: center; transition: border-color var(--transition-fast), background var(--transition-fast); }
      .sizes input { padding-inline: 6px; text-align: center; }
      .sizes span { color: var(--text-muted); font-size: var(--font-size-xs); font-variant-numeric: tabular-nums; }
      .sizes .changed { border-color: var(--color-primary); background: var(--color-primary-light); } .sizes .wrong { border-color: var(--color-danger); background: var(--color-danger-bg); }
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

  /** What was typed for each size. Empty ones stay as they are. */
  readonly bySize = signal<Record<string, number | null>>({});
  readonly label = sizeLabel;
  readonly sign = computed(() => STOCK_REASONS.find((r) => r.value === this.reason())!.sign);
  readonly rows = computed(() =>
    (this.product()?.sizes ?? []).map(({ sizeCode, stockQuantity: now }) => {
      const units = this.bySize()[sizeCode] ?? null;
      const change = this.changeFrom(units, now);
      return { sizeCode, now, units, change, after: now + change };
    }),
  );
  readonly short = computed(() => this.rows().find((r) => r.after < 0));
  readonly change = computed(() =>
    this.rows().length ? this.rows().reduce((sum, r) => sum + r.change, 0) : this.changeFrom(this.units(), this.product()?.stockQuantity ?? 0),
  );
  readonly after = computed(() => (this.product()?.stockQuantity ?? 0) + this.change());
  readonly valid = computed(() => {
    const right = (units: number | null) => Number.isInteger(units) && (this.sign() ? units! > 0 : units! >= 0);
    const typed = this.rows().filter((r) => r.units !== null);
    if (this.rows().length) return !this.short() && typed.every((r) => right(r.units)) && typed.some((r) => r.change);
    return right(this.units()) && this.change() !== 0 && this.after() >= 0;
  });

  /** A new count is sent as the difference from what was in stock. */
  private changeFrom(units: number | null, now: number): number {
    if (units === null) return 0;
    return this.sign() ? units * this.sign() : units - now;
  }

  setUnits(sizeCode: string, units: number | null): void {
    this.bySize.update((all) => ({ ...all, [sizeCode]: units }));
  }

  constructor() {
    effect(() => {
      if (this.product()) {
        this.reason.set('RECEIVED');
        this.units.set(null);
        this.note.set('');
        this.bySize.set({});
      }
    });
  }

  save(): void {
    const product = this.product();
    if (!product || !this.valid() || this.saving()) return;
    this.saving.set(true);
    const changes = this.rows().length ? this.rows().filter((r) => r.change) : [{ sizeCode: undefined, change: this.change() }];
    concat(...changes.map((c) => this.productService.adjustStock(product.referenceId, c.change, this.reason(), this.note().trim(), c.sizeCode)))
      .pipe(last())
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.notification.success(`${product.name} now has ${res.data.stockQuantity} in stock`, 'Stock changed');
          this.changed.emit(res.data);
        },
        error: (err) => {
          this.saving.set(false);
          this.notification.error(err?.error?.message || 'The stock could not be changed');
          // Sizes before the one that failed were saved, so the page needs the numbers as they are now.
          if (changes.length > 1) this.productService.getDetail(product.referenceId).subscribe({ next: (res) => this.changed.emit(res.data), error: () => undefined });
        },
      });
  }
}
