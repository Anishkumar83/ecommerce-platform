import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ReturnRequest } from '../../../core/models/order.models';
import { OrderService } from '../../../core/services/order.service';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { RETURN_STATUSES, returnReason, returnStatus } from '../order-labels';
import { sizeLabel } from '../../products/product-labels';

@Component({
  selector: 'app-return-list',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, RouterModule, AvatarComponent, DataTableComponent, FilterBarComponent, PageHeaderComponent, SearchBarComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page">
      <app-page-header title="Returns" subtitle="What customers want to send back, for their money or for another size." />
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else {
        <app-data-table
          [columns]="columns"
          [data]="requests()"
          [loading]="loading()"
          [rowClickable]="true"
          [page]="page()"
          [size]="size()"
          [totalElements]="total()"
          [totalPages]="pages()"
          emptyTitle="No returns match"
          emptyDescription="When a customer asks to send something back, it appears here."
          (rowClick)="open($event)"
          (pageChange)="page.set($event); load()"
          (sizeChange)="size.set($event); reload()"
        >
          <app-filter-bar toolbar [hasActiveFilters]="hasFilters()" (reset)="reset()">
            <ng-container filters>
              <app-search-bar placeholder="Customer, order or seller" [value]="query()" (searchChange)="query.set($event); reload()" />
              <div class="segmented" role="group" aria-label="Status">
                <button type="button" [attr.aria-pressed]="!status()" (click)="status.set(''); reload()">All</button>
                @for (s of statuses; track s.value) {
                  <button type="button" [attr.aria-pressed]="status() === s.value" (click)="status.set(s.value); reload()">{{ s.label }}</button>
                }
              </div>
            </ng-container>
          </app-filter-bar>
          <ng-template #cellTemplate let-val let-row="row" let-col="column">
            @switch (col.key) {
              @case ('customerName') {
                <span class="person">
                  <app-avatar [name]="val" />
                  <span>
                    <a class="cell-main" [routerLink]="['/order/returns', row.referenceId]" (click)="$event.stopPropagation()">{{ val }}</a>
                    <span class="cell-sub">{{ reason(row.reasonCode) }}</span>
                  </span>
                </span>
              }
              @case ('lines') {
                <span class="cell-main">{{ val[0].productName }}{{ val.length > 1 ? ' and ' + (val.length - 1) + ' more' : '' }}</span>
                @if (val[0].newSizeCode) { <span class="cell-sub">{{ sizeName(val[0].sizeCode) }} for {{ sizeName(val[0].newSizeCode) }}</span> }
              }
              @case ('kindCode') {
                @if (val === 'EXCHANGE') { Another size } @else { <span class="nowrap">{{ row.refundAmount | currency: row.currencyCode : 'symbol' : '1.0-2' }} back</span> }
              }
              @case ('statusCode') {
                <app-status-badge [status]="returnStatus(val).badge" [customLabel]="returnStatus(val).label" />
              }
              @case ('createdAt') {
                <span class="nowrap">{{ val | date: 'd MMM y, HH:mm' }}</span>
              }
              @default {
                {{ val }}
              }
            }
          </ng-template>
        </app-data-table>
      }
    </div>
  `,
  styles: [`.nowrap { white-space: nowrap; } .segmented { max-width: 100%; overflow-x: auto; }`],
})
export class ReturnListComponent implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly statuses = RETURN_STATUSES;
  readonly returnStatus = returnStatus;
  readonly reason = returnReason;
  readonly sizeName = sizeLabel;
  readonly requests = signal<ReturnRequest[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(0);
  readonly size = signal(20);
  readonly total = signal(0);
  readonly pages = signal(0);
  readonly query = signal('');
  readonly status = signal('');
  readonly hasFilters = computed(() => !!(this.query() || this.status()));

  readonly columns: TableColumn[] = [
    { key: 'customerName', label: 'Customer' },
    { key: 'lines', label: 'Sends back' },
    { key: 'kindCode', label: 'Wants', width: '150px' },
    { key: 'sellerName', label: 'Seller', width: '150px' },
    { key: 'statusCode', label: 'Status', width: '130px' },
    { key: 'createdAt', label: 'Asked', width: '170px' },
  ];

  private request = 0;

  ngOnInit(): void {
    this.status.set(this.route.snapshot.queryParamMap.get('status') ?? '');
    this.load();
  }

  load(): void {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set('');
    this.orderService
      .searchReturns({ query: this.query() || undefined, statusCode: this.status() || undefined, page: this.page(), size: this.size() })
      .subscribe({
        next: (res) => {
          if (request !== this.request) return;
          this.requests.set(res.data.items ?? []);
          this.total.set(res.data.totalElements);
          this.pages.set(res.data.totalPages);
          this.loading.set(false);
        },
        error: (err) => {
          if (request !== this.request) return;
          this.loading.set(false);
          this.error.set(err?.error?.message || 'The returns could not be loaded.');
        },
      });
  }

  reload(): void {
    this.page.set(0);
    this.load();
  }

  reset(): void {
    this.query.set('');
    this.status.set('');
    this.reload();
  }

  open(request: ReturnRequest): void {
    this.router.navigate(['/order/returns', request.referenceId]);
  }
}
