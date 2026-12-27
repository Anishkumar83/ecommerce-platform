import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Product } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { fromField, stateOf, toField } from '../home/home-words';
import { ProductPickerComponent } from '../home/product-picker.component';
import { ProductThumbComponent } from '../product-thumb.component';

/** Products that cost less for a while. Customers pay the deal price until it ends. */
@Component({
  selector: 'app-deals',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, ConfirmDialogComponent, DataTableComponent, DrawerComponent, IconComponent, PageHeaderComponent, ProductPickerComponent, ProductThumbComponent, StatusBadgeComponent],
  template: `
    <div class="page">
      <app-page-header title="Deals" subtitle="Products that cost less for a while. Customers pay the deal price until it ends.">
        <a routerLink="/product/home" class="btn btn-secondary">Shop front page</a>
        <button type="button" class="btn btn-primary" (click)="open(null)"><app-icon name="plus" />Add deal</button>
      </app-page-header>
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert"><span>{{ error() }}</span><button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button></div>
      } @else {
        <app-data-table [columns]="columns" [data]="deals()" [loading]="loading()" [rowClickable]="true" [showPagination]="false" emptyTitle="No deals yet" emptyDescription="Choose a product, a lower price and when it ends." (rowClick)="open($event)">
          <ng-template #cellTemplate let-val let-row="row" let-col="column">
            @switch (col.key) {
              @case ('name') { <span class="person"><app-product-thumb [image]="row.imageReferences[0]" [size]="42" /><span><button type="button" class="open cell-main" (click)="open(row); $event.stopPropagation()">{{ val }}</button><span class="cell-sub">{{ row.sellerName }}</span></span></span> }
              @case ('dealPrice') { <b class="nowrap">{{ val | currency: row.currencyCode : 'symbol' : '1.0-2' }}</b><span class="cell-sub">instead of {{ row.price | currency: row.currencyCode : 'symbol' : '1.0-2' }}</span> }
              @case ('off') { {{ percent(row.dealPrice, row.price) }}% }
              @case ('dealEndsAt') { <span class="nowrap">{{ val | date: 'd MMM y, HH:mm' }}</span>@if (state(row).label === 'Planned') { <span class="cell-sub">from {{ row.dealStartsAt | date: 'd MMM, HH:mm' }}</span> } }
              @case ('state') { <app-status-badge [status]="state(row).badge" [customLabel]="state(row).label" /> }
              @case ('actions') { <button type="button" class="btn-icon" [attr.aria-label]="'End the deal of ' + row.name" (click)="ending.set(row); $event.stopPropagation()"><app-icon name="trash" /></button> }
            }
          </ng-template>
        </app-data-table>
      }
    </div>

    <app-drawer [isOpen]="editing()" [title]="product()?.dealPrice ? 'Change deal' : 'Add deal'" width="min(520px, 100vw)" (close)="editing.set(false)">
      <form id="dealForm" class="flex flex-col gap-5" (ngSubmit)="save()">
        @if (product(); as p) {
          <div class="chosen"><app-product-thumb [image]="p.imageReferences[0]" [size]="52" /><span><span class="cell-main">{{ p.name }}</span><span class="cell-sub">{{ p.price | currency: p.currencyCode : 'symbol' : '1.0-2' }}, sold by {{ p.sellerName }}</span></span>@if (!p.dealPrice) { <button type="button" class="btn btn-secondary btn-sm" (click)="product.set(null)">Another</button> }</div>
          <div class="form-group">
            <label class="form-label" for="dealPrice">Deal price<span class="required">*</span></label>
            <input id="dealPrice" name="dealPrice" type="number" min="0.01" step="0.01" class="form-control" [class.is-invalid]="price() !== null && !priceOk()" [ngModel]="price()" (ngModelChange)="price.set($event)" />
            <span [class]="price() !== null && !priceOk() ? 'form-error' : 'form-hint'">{{ priceOk() ? percent(price()!, p.price) + '% less. The seller earns that much less, too.' : 'Has to be lower than ' + (p.price | currency: p.currencyCode : 'symbol' : '1.0-2') + '.' }}</span>
            <span class="quick">@for (o of [10, 20, 30, 50]; track o) { <button type="button" class="btn btn-secondary btn-sm" (click)="price.set(less(p.price, o))">−{{ o }}%</button> }</span>
          </div>
          <div class="form-group"><label class="form-label" for="dealFrom">From</label><input id="dealFrom" name="dealFrom" type="datetime-local" class="form-control" [ngModel]="from()" (ngModelChange)="from.set($event)" /><span class="form-hint">Empty: right away.</span></div>
          <div class="form-group">
            <label class="form-label" for="dealUntil">Until<span class="required">*</span></label><input id="dealUntil" name="dealUntil" type="datetime-local" class="form-control" [ngModel]="until()" (ngModelChange)="until.set($event)" />
            <span class="quick"><button type="button" class="btn btn-secondary btn-sm" (click)="tonight(0)">Tonight</button><button type="button" class="btn btn-secondary btn-sm" (click)="tonight(1)">Tomorrow night</button><button type="button" class="btn btn-secondary btn-sm" (click)="tonight(7)">In a week</button></span>
          </div>
        } @else {
          <div class="form-group"><span class="form-label">Which product?</span><app-product-picker (picked)="choose($event)" /></div>
        }
        @if (problem()) { <div class="notice notice-danger" role="alert">{{ problem() }}</div> }
      </form>
      <ng-container footer><button type="button" class="btn btn-secondary" (click)="editing.set(false)">Cancel</button><button type="submit" form="dealForm" class="btn btn-primary" [disabled]="saving() || !product() || !priceOk() || !until()">Save deal</button></ng-container>
    </app-drawer>
    <app-confirm-dialog [isOpen]="!!ending()" title="End this deal?" message="From now on customers pay the ordinary price again." confirmText="End deal" [isDanger]="true" [loading]="saving()" (confirm)="end()" (cancel)="ending.set(null)" />
  `,
  styles: [`
    .open { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; text-align: left; cursor: pointer; } .open:hover { color: var(--color-primary); } .nowrap { white-space: nowrap; }
    .chosen { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3); border-radius: var(--radius-md); background: var(--bg-inset); } .chosen > span { flex: 1; min-width: 0; } .quick { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-top: var(--space-1); }
  `],
})
export class DealsComponent implements OnInit {
  private readonly products = inject(ProductService);
  private readonly notification = inject(NotificationService);

  readonly columns: TableColumn[] = [
    { key: 'name', label: 'Product' }, { key: 'dealPrice', label: 'Deal price', width: '170px', align: 'right' }, { key: 'off', label: 'Less', width: '80px', align: 'right' },
    { key: 'dealEndsAt', label: 'Ends', width: '180px' }, { key: 'state', label: 'Status', width: '120px' }, { key: 'actions', label: '', width: '60px', align: 'right' },
  ];
  readonly deals = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly editing = signal(false);
  readonly product = signal<Product | null>(null);
  readonly price = signal<number | null>(null);
  readonly from = signal('');
  readonly until = signal('');
  readonly saving = signal(false);
  readonly problem = signal('');
  readonly ending = signal<Product | null>(null);
  readonly priceOk = computed(() => {
    const price = this.price();
    return price !== null && price > 0 && price < (this.product()?.price ?? 0) && Math.abs(price * 100 - Math.round(price * 100)) < 1e-6;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set('');
    this.products.getDeals().subscribe({
      next: (res) => {
        this.deals.set(res.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'The deals could not be loaded.');
      },
    });
  }

  state(p: Product) {
    const state = stateOf({ activeCode: 'ACTV', startsAt: p.dealStartsAt ?? null, endsAt: p.dealEndsAt ?? null });
    return state.shown ? { ...state, label: 'Running' } : state;
  }

  percent(price: number, ordinary: number): number {
    return Math.floor((1 - price / ordinary) * 100 + 1e-9);
  }

  less(price: number, percent: number): number {
    return Math.round(price * (100 - percent)) / 100;
  }

  open(product: Product | null): void {
    this.product.set(product);
    this.price.set(product?.dealPrice ?? null);
    this.from.set(toField(product?.dealStartsAt));
    this.until.set(toField(product?.dealEndsAt));
    this.problem.set('');
    this.editing.set(true);
  }

  /** The search knows the product, but maybe not its latest version. */
  choose(product: Product): void {
    this.open(product);
    this.products.getDetail(product.referenceId).subscribe({ next: (res) => this.product()?.referenceId === res.data.referenceId && this.open(res.data), error: () => undefined });
  }

  tonight(days: number): void {
    const end = new Date();
    end.setDate(end.getDate() + days);
    end.setHours(23, 59, 0, 0);
    this.until.set(toField(end.toISOString()));
  }

  save(): void {
    const product = this.product();
    if (!product || !this.priceOk() || !this.until() || this.saving()) return;
    this.saving.set(true);
    this.problem.set('');
    this.products.saveDeal(product, this.price()!, fromField(this.from()), fromField(this.until())!).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.editing.set(false);
        this.notification.success(`${res.data.name} is a deal`, 'Deal saved');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.problem.set(err?.error?.message || 'The deal could not be saved.');
      },
    });
  }

  end(): void {
    const product = this.ending();
    if (!product) return;
    this.saving.set(true);
    this.products.removeDeal(product.referenceId).subscribe({
      next: () => {
        this.saving.set(false);
        this.ending.set(null);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.ending.set(null);
        this.notification.error(err?.error?.message || 'The deal could not be ended');
      },
    });
  }
}
