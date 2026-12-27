import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Attribute, ProductCategory } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { CATEGORY_AUDIENCES, SIZE_SCALES } from '../product-labels';

type Use = 'NONE' | 'OPTIONAL' | 'REQUIRED';

/** Edits a category and says which details its products have. `category` is 'new' for a new main category. */
@Component({
  selector: 'app-category-drawer',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, DrawerComponent],
  template: `
    <app-drawer [isOpen]="!!category()" [title]="editing() ? 'Edit category' : 'Add category'" width="520px" (close)="closed.emit()">
      <form id="categoryForm" class="flex flex-col gap-5" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="form-group">
          <label for="categoryName" class="form-label">Name<span class="required">*</span></label>
          <input id="categoryName" class="form-control" maxlength="100" formControlName="name" [class.is-invalid]="nameInvalid()" />
          @if (nameInvalid()) {
            <span class="form-error">Enter a name.</span>
          }
        </div>
        <div class="pair">
          <div class="form-group">
            <label for="categoryParent" class="form-label">Part of</label>
            <select id="categoryParent" class="form-control form-select" formControlName="parentReferenceId" (change)="setParent()">
              <option value="">Nothing, it is a main category</option>
              @for (p of parents(); track p.referenceId) {
                <option [value]="p.referenceId">{{ p.name }}</option>
              }
            </select>
            @if (hasChildren()) {
              <span class="form-hint">It has subcategories, so it stays a main category.</span>
            }
          </div>
          <div class="form-group">
            <label for="categoryOrder" class="form-label">Position</label>
            <input id="categoryOrder" type="number" step="1" class="form-control" formControlName="sortOrder" />
            <span class="form-hint">Lower comes first.</span>
          </div>
        </div>
        <div class="form-group">
          <label for="categoryDescription" class="form-label">Description</label>
          <textarea id="categoryDescription" class="form-control description" rows="2" maxlength="500" formControlName="description"></textarea>
        </div>

        <div class="halves">
          <div class="form-group">
            <label for="categoryAudience" class="form-label">Who its products are for</label>
            <select id="categoryAudience" class="form-control form-select" formControlName="audienceCode">
              @if (parent(); as p) { <option value="">As in {{ p.name }}</option> }
              @for (a of audiences; track a.value) { <option [value]="a.value">{{ a.label }}</option> }
            </select>
          </div>
          <div class="form-group">
            <label for="categorySizes" class="form-label">Sizes</label>
            <select id="categorySizes" class="form-control form-select" formControlName="sizeScaleCode">
              @if (parent(); as p) { <option value="">As in {{ p.name }}</option> }
              @for (z of scales; track z.value) { <option [value]="z.value">{{ z.label }}</option> }
            </select>
          </div>
        </div>

        <section aria-labelledby="detailsHeading">
          <h3 id="detailsHeading">Details of its products</h3>
          <p class="form-hint">Sellers fill these in, and customers filter by them. Required ones must be there before a product goes on sale.</p>
          @if (attributes(); as list) {
            @if (rows().length) {
              <ul class="details">
                @for (row of rows(); track row.attribute.referenceId) {
                  <li [class.used]="use(row.attribute.referenceId) !== 'NONE' || row.inherited">
                    <span class="what">
                      <span class="cell-main">
                        {{ row.attribute.name }}
                        @if (row.inherited) {
                          <span class="tag">From {{ parent()?.name }}, {{ row.inherited.required ? 'required' : 'optional' }}</span>
                        }
                        @if (row.attribute.activeCode !== 'ACTV') {
                          <span class="tag">Retired</span>
                        }
                      </span>
                      <span class="cell-sub text-truncate">{{ row.preview || 'No choices yet' }}</span>
                    </span>
                    <span class="segmented" role="group" [attr.aria-label]="row.attribute.name">
                      @for (o of row.uses; track o.value) {
                        <button type="button" [attr.aria-pressed]="use(row.attribute.referenceId) === o.value" (click)="setUse(row.attribute.referenceId, o.value)">{{ o.label }}</button>
                      }
                    </span>
                  </li>
                }
              </ul>
            } @else {
              <p class="notice details">There are no details yet, such as fabric or colour.</p>
            }
            <a routerLink="/product/details">Manage details and their choices</a>
          } @else {
            <p class="notice notice-warning details">The details could not be loaded. You can still save the rest, and the details stay as they are.</p>
          }
        </section>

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
        <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cancel</button>
        <button type="submit" form="categoryForm" class="btn btn-primary" [disabled]="saving()">Save category</button>
      </ng-container>
    </app-drawer>
  `,
  styles: [
    `
      .pair { display: grid; grid-template-columns: minmax(0, 1fr) 110px; gap: var(--space-4); align-items: start; }
      .halves { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--space-4); }
      .description { min-height: 60px; }
      .details { margin: var(--space-3) 0; }
      ul.details { padding: 0; list-style: none; border: 1px solid var(--border-default); border-radius: var(--radius-md); }
      li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2) var(--space-3); padding: var(--space-2) var(--space-3); transition: background var(--transition-fast), box-shadow var(--transition-normal); }
      li + li { border-top: 1px solid var(--border-subtle); }
      li.used { background: var(--bg-subtle); box-shadow: inset 3px 0 0 var(--color-primary); }
      .cell-main .tag { margin-left: 2px; font-weight: 400; }
      .what { flex: 1 1 150px; min-width: 0; }
    `,
  ],
})
export class CategoryDrawerComponent {
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);

  readonly category = input<ProductCategory | 'new' | null>(null);
  readonly categories = input<ProductCategory[]>([]);
  /** Null when they could not be loaded. */
  readonly attributes = input<Attribute[] | null>(null);
  readonly closed = output<void>();
  readonly saved = output<ProductCategory>();

  readonly audiences = CATEGORY_AUDIENCES;
  readonly scales = SIZE_SCALES;
  readonly saving = signal(false);
  readonly parentId = signal('');
  private readonly uses = signal<Record<string, Use>>({});

  readonly editing = computed(() => {
    const category = this.category();
    return category === 'new' ? null : category;
  });
  readonly hasChildren = computed(() => {
    const id = this.editing()?.referenceId;
    return !!id && this.categories().some((c) => c.parentReferenceId === id);
  });
  readonly parents = computed(() => {
    const editing = this.editing();
    return this.categories().filter(
      (c) => !c.parentReferenceId && c.referenceId !== editing?.referenceId && (c.activeCode === 'ACTV' || c.referenceId === editing?.parentReferenceId),
    );
  });
  readonly parent = computed(() => this.categories().find((c) => c.referenceId === this.parentId()));

  /** Every detail in use, inherited ones first, and those the category already has. */
  readonly rows = computed(() => {
    const own = this.editing()?.attributes ?? [];
    return (this.attributes() ?? [])
      .map((attribute) => {
        const inherited = this.parent()?.attributes?.find((a) => a.attributeReferenceId === attribute.referenceId);
        return {
          attribute,
          inherited,
          preview: attribute.options.filter((o) => o.activeCode === 'ACTV').map((o) => o.name).join(', '),
          uses: [
            { value: 'NONE' as Use, label: inherited ? `As in ${this.parent()!.name}` : 'Not used' },
            { value: 'OPTIONAL' as Use, label: 'Optional' },
            { value: 'REQUIRED' as Use, label: 'Required' },
          ],
        };
      })
      .filter(({ attribute, inherited }) => attribute.activeCode === 'ACTV' || inherited || own.some((a) => a.attributeReferenceId === attribute.referenceId))
      .sort((a, b) => Number(!!b.inherited) - Number(!!a.inherited) || a.attribute.sortOrder - b.attribute.sortOrder);
  });

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    description: [''],
    parentReferenceId: [''],
    sortOrder: [0],
    audienceCode: ['NONE'],
    sizeScaleCode: ['NONE'],
    inUse: [true],
  });

  constructor() {
    effect(() => {
      if (this.category()) untracked(() => this.reset());
    });
  }

  private reset(): void {
    const category = this.editing();
    const parentReferenceId = category?.parentReferenceId ?? '';
    this.form.reset({
      name: category?.name ?? '',
      description: category?.description ?? '',
      parentReferenceId,
      sortOrder: category?.sortOrder ?? nextPosition(this.categories(), null),
      audienceCode: category?.audienceCode ?? (parentReferenceId ? '' : 'NONE'),
      sizeScaleCode: category?.sizeScaleCode ?? (parentReferenceId ? '' : 'NONE'),
      inUse: category?.activeCode !== 'INACTV',
    });
    const parentControl = this.form.controls.parentReferenceId;
    if (this.hasChildren()) parentControl.disable();
    else parentControl.enable();
    this.parentId.set(parentReferenceId);
    this.uses.set(Object.fromEntries((category?.attributes ?? []).map((a) => [a.attributeReferenceId, a.required ? 'REQUIRED' : 'OPTIONAL'])));
  }

  /** Only a subcategory can follow another one. */
  setParent(): void {
    const parent = this.form.getRawValue().parentReferenceId;
    this.parentId.set(parent);
    const follows = parent ? '' : 'NONE';
    for (const control of [this.form.controls.audienceCode, this.form.controls.sizeScaleCode]) {
      if (control.value === (parent ? 'NONE' : '')) control.setValue(follows);
    }
  }

  nameInvalid(): boolean {
    return this.form.controls.name.invalid && this.form.controls.name.touched;
  }

  use(attributeReferenceId: string): Use {
    return this.uses()[attributeReferenceId] ?? 'NONE';
  }

  setUse(attributeReferenceId: string, use: Use): void {
    this.uses.update((all) => ({ ...all, [attributeReferenceId]: use }));
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { inUse, parentReferenceId, ...value } = this.form.getRawValue();
    const category = this.editing();
    this.saving.set(true);
    this.productService
      .saveCategory({
        ...value,
        name: value.name.trim(),
        sortOrder: value.sortOrder ?? 0,
        activeCode: inUse ? 'ACTV' : 'INACTV',
        referenceId: category?.referenceId,
        version: category?.version,
        parentReferenceId: parentReferenceId || null,
        attributes: this.attributes()
          ? this.rows()
              .map(({ attribute }) => attribute.referenceId)
              .filter((id) => this.use(id) !== 'NONE')
              .map((id) => ({ attributeReferenceId: id, required: this.use(id) === 'REQUIRED' }))
          : undefined,
      })
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.notification.success(`${res.data.name} saved`);
          this.saved.emit(res.data);
        },
        error: (err) => {
          this.saving.set(false);
          this.notification.error(err?.error?.message || 'The category could not be saved');
        },
      });
  }
}

/** The place after the last category with the same parent. */
export const nextPosition = (categories: ProductCategory[], parentReferenceId: string | null) =>
  Math.max(0, ...categories.filter((c) => (c.parentReferenceId ?? null) === parentReferenceId).map((c) => c.sortOrder)) + 1;
