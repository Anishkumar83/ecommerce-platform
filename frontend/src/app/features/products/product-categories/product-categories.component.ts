import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProductCategory } from '../../../core/models/product.models';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

/** Everyone who sells can see the categories. Only staff can change them. */
@Component({
  selector: 'app-product-categories',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, DataTableComponent, DrawerComponent, IconComponent, PageHeaderComponent, StatusBadgeComponent],
  template: `
    <div class="page">
      <app-page-header title="Categories" subtitle="How products are grouped, in the order customers will see them.">
        @if (canEdit) {
          <button type="button" class="btn btn-primary" (click)="edit(null)"><app-icon name="plus" />Add category</button>
        }
      </app-page-header>
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else {
        <app-data-table [columns]="columns" [data]="categories()" [loading]="loading()" [showPagination]="false" emptyTitle="No categories yet" emptyDescription="Products need a category, so add one first.">
          <ng-template #cellTemplate let-val let-row="row" let-col="column">
            @switch (col.key) {
              @case ('name') {
                <span class="cell-main">{{ val }}</span>
                @if (row.description) {
                  <span class="cell-sub">{{ row.description }}</span>
                }
              }
              @case ('productCount') {
                <a routerLink="/product/list" [queryParams]="{ category: row.referenceId }" [attr.aria-label]="val + ' products in ' + row.name">{{ val }}</a>
              }
              @case ('activeCode') {
                <app-status-badge [status]="val" [customLabel]="val === 'ACTV' ? 'In use' : 'Retired'" />
              }
              @case ('actions') {
                <button type="button" class="btn-icon" title="Edit" [attr.aria-label]="'Edit ' + row.name" (click)="edit(row)"><app-icon name="edit" /></button>
              }
              @default {
                {{ val }}
              }
            }
          </ng-template>
        </app-data-table>
      }
    </div>

    <app-drawer [isOpen]="open()" [title]="editing() ? 'Edit category' : 'Add category'" (close)="open.set(false)">
      <form id="categoryForm" class="flex flex-col gap-5" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="form-group">
          <label for="categoryName" class="form-label">Name<span class="required">*</span></label>
          <input id="categoryName" class="form-control" maxlength="100" formControlName="name" [class.is-invalid]="nameInvalid()" />
          @if (nameInvalid()) {
            <span class="form-error">Enter a name.</span>
          }
        </div>
        <div class="form-group">
          <label for="categoryDescription" class="form-label">Description</label>
          <textarea id="categoryDescription" class="form-control" rows="3" maxlength="500" formControlName="description"></textarea>
        </div>
        <div class="form-group">
          <label for="categoryOrder" class="form-label">Position</label>
          <input id="categoryOrder" type="number" step="1" class="form-control" formControlName="sortOrder" />
          <span class="form-hint">Lower numbers come first.</span>
        </div>
        @if (editing()) {
          <label class="choice">
            <input type="checkbox" formControlName="inUse" />
            <span>
              <span class="cell-main">In use</span>
              <span class="cell-sub">Products already in a retired category stay there, but no new ones can join.</span>
            </span>
          </label>
        }
      </form>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="open.set(false)">Cancel</button>
        <button type="submit" form="categoryForm" class="btn btn-primary" [disabled]="saving()">Save category</button>
      </ng-container>
    </app-drawer>
  `,
})
export class ProductCategoriesComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);
  private readonly auth = inject(AuthService);

  readonly canEdit = this.auth.hasPermission('PRODUCT_WRITE') && this.auth.hasPermission('PRODUCT_ALL');
  readonly categories = signal<ProductCategory[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly open = signal(false);
  readonly editing = signal<ProductCategory | null>(null);
  readonly saving = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    description: [''],
    sortOrder: [0],
    inUse: [true],
  });

  readonly columns: TableColumn[] = [
    { key: 'sortOrder', label: 'Position', width: '100px', align: 'right' },
    { key: 'name', label: 'Category' },
    { key: 'productCount', label: 'Products', width: '120px', align: 'right' },
    { key: 'activeCode', label: 'Status', width: '140px' },
    ...(this.canEdit ? [{ key: 'actions', label: '', width: '70px', align: 'right' } as TableColumn] : []),
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.productService.getCategories().subscribe({
      next: (res) => {
        this.categories.set(res.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'The categories could not be loaded.');
      },
    });
  }

  nameInvalid(): boolean {
    return this.form.controls.name.invalid && this.form.controls.name.touched;
  }

  edit(category: ProductCategory | null): void {
    this.editing.set(category);
    this.form.reset({
      name: category?.name ?? '',
      description: category?.description ?? '',
      sortOrder: category?.sortOrder ?? Math.max(0, ...this.categories().map((c) => c.sortOrder)) + 1,
      inUse: category?.activeCode !== 'INACTV',
    });
    this.open.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { inUse, ...value } = this.form.getRawValue();
    const category = this.editing();
    this.saving.set(true);
    this.productService
      .saveCategory({ ...value, sortOrder: value.sortOrder ?? 0, activeCode: inUse ? 'ACTV' : 'INACTV', referenceId: category?.referenceId, version: category?.version })
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.open.set(false);
          this.notification.success(`${res.data.name} saved`);
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.notification.error(err?.error?.message || 'The category could not be saved');
        },
      });
  }
}
