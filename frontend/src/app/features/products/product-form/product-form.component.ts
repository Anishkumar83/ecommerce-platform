import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin, of, Subscription } from 'rxjs';
import { Audience, CategoryAttribute, Product, ProductCategory, ProductSeller } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { CategoryPickerComponent } from '../category-picker.component';
import { ChipPickerComponent } from '../chip-picker.component';
import { AUDIENCES, sizeChips, CURRENCIES } from '../product-labels';

/** Adds a product, or edits one when the address names it. */
@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, CategoryPickerComponent, ChipPickerComponent, PageHeaderComponent, SkeletonComponent],
  template: `
    <div class="page">
      <app-page-header
        [title]="refId ? 'Edit product' : 'Add product'"
        [subtitle]="refId ? '' : 'It is saved as a draft. You put it on sale when it is ready.'"
        [breadcrumbs]="[{ label: 'Products', url: '/product/list' }, { label: product()?.name ?? 'Add product' }]"
      />
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else if (loading()) {
        <div class="panel panel-body"><app-skeleton [lines]="8" height="2.2rem" gap="18px" /></div>
      } @else if (!sellers().length) {
        <div class="notice notice-warning">
          Your account is not linked to a seller, so there is nobody to add products for. Ask an administrator to link
          you.
        </div>
      } @else {
        <form class="panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <section class="form-section">
            <div class="form-section-intro">
              <h2>What it is</h2>
              <p>Customers will see the name and description.</p>
            </div>
            <div class="form-fields">
              <div class="form-group field-wide">
                <label for="name" class="form-label">Name<span class="required">*</span></label>
                <input
                  id="name"
                  formControlName="name"
                  [class.is-invalid]="invalid('name')"
                  [attr.aria-invalid]="invalid('name')"
                  aria-describedby="name-note"
                  class="form-control"
                  maxlength="200"
                />
                @if (invalid('name')) {
                  <span id="name-note" class="form-error">Enter a name.</span>
                }
              </div>
              <div class="form-group field-wide">
                <label for="description" class="form-label">Description</label>
                <textarea
                  id="description"
                  formControlName="description"
                  [class.is-invalid]="invalid('description')"
                  [attr.aria-invalid]="invalid('description')"
                  aria-describedby="description-note"
                  class="form-control description"
                  rows="2"
                  maxlength="5000"
                ></textarea>
              </div>
            </div>
          </section>
          <section class="form-section">
            <div class="form-section-intro">
              <h2>Category and details</h2>
              <p>Customers browse by category and filter by these details.</p>
            </div>
            <div class="form-fields">
              <app-category-picker
                class="field-wide"
                [categories]="categories()"
                [value]="category()"
                [current]="product()?.categoryReferenceId ?? ''"
                [invalid]="invalid('categoryReferenceId')"
                (valueChange)="setCategory($event)"
              />
              @if (asksAudience()) {
                <div class="detail field-wide" [class.is-invalid]="lacksAudience()" [attr.tabindex]="lacksAudience() ? -1 : null">
                  <span class="form-label">Made for<span class="required" title="Needed before it goes on sale">*</span></span>
                  <app-chip-picker label="Made for" [required]="true" [chips]="audiences" [selected]="audience() ? [audience()!] : []" (selectedChange)="audience.set($any($event[0]))" />
                  @if (lacksAudience()) {
                    <span class="form-error">Choose who it is made for. A product on sale needs it.</span>
                  }
                </div>
              }
              @if (possibleSizes().length) {
                <div class="detail field-wide" [class.is-invalid]="lacksSizes()" [attr.tabindex]="lacksSizes() ? -1 : null">
                  <div class="detail-head">
                    <span class="form-label">Sizes<span class="required" title="Needed before it goes on sale">*</span></span>
                    <span class="form-hint">Every size it comes in. Each one gets its own stock.</span>
                  </div>
                  <app-chip-picker label="Sizes" [required]="true" [multiple]="true" [chips]="possibleSizes()" [selected]="sizes()" (selectedChange)="chooseSizes($event)" />
                  @if (lacksSizes()) {
                    <span class="form-error">Choose at least one size. A product on sale needs it.</span>
                  } @else if (uncounted()) {
                    <span class="form-hint">There are {{ uncounted() }} units in stock without a size. Set the stock to 0 first, then choose the sizes and count each one.</span>
                  }
                </div>
              }
              @if (attributesLoading()) {
                <app-skeleton class="field-wide" [lines]="2" height="34px" gap="12px" />
              } @else if (attributesError()) {
                <div class="notice notice-danger field-wide flex-wrap items-center justify-between" role="alert">
                  <span>{{ attributesError() }}</span>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="loadAttributes()">Try again</button>
                </div>
              } @else {
                @for (a of attributes(); track a.referenceId) {
                  <div
                    class="detail"
                    [class.field-wide]="a.options.length > 6"
                    [class.is-invalid]="missing(a)"
                    [attr.tabindex]="missing(a) ? -1 : null"
                    [style.animationDelay.ms]="$index * 50"
                  >
                    <div class="detail-head">
                      <span class="form-label">{{ a.name }}@if (a.required) {<span class="required" title="Needed before it goes on sale">*</span>}</span>
                      @if (selectedOf(a).length) {
                        <button type="button" class="clear" [attr.aria-label]="'Clear ' + a.name" (click)="choose(a, [])">Clear</button>
                      } @else if (a.multiple) {
                        <span class="form-hint">Choose all that fit</span>
                      }
                    </div>
                    <app-chip-picker [label]="a.name" [required]="a.required" [chips]="a.options" [multiple]="a.multiple" [selected]="selectedOf(a)" (selectedChange)="choose(a, $event)" />
                    @if (missing(a)) {
                      <span class="form-error">Choose {{ a.name.toLowerCase() }}. A product on sale needs it.</span>
                    }
                  </div>
                }
                @if (needed()) {
                  <p class="form-hint field-wide" aria-live="polite">{{ needed() }}</p>
                }
              }
            </div>
          </section>
          <section class="form-section">
            <div class="form-section-intro">
              <h2>Selling it</h2>
              <p>The seller cannot be changed later. You add stock from the product page after saving.</p>
            </div>
            <div class="form-fields">
              <div class="form-group">
                <label for="seller" class="form-label">Seller<span class="required">*</span></label>
                <select
                  id="seller"
                  formControlName="sellerPartyReferenceId"
                  [class.is-invalid]="invalid('sellerPartyReferenceId')"
                  [attr.aria-invalid]="invalid('sellerPartyReferenceId')"
                  aria-describedby="seller-note"
                  class="form-control form-select"
                >
                  <option value="" disabled>Choose one</option>
                  @for (s of sellers(); track s.partyReferenceId) {
                    <option [value]="s.partyReferenceId">{{ s.name }}</option>
                  }
                </select>
                @if (invalid('sellerPartyReferenceId')) {
                  <span id="seller-note" class="form-error">Choose a seller.</span>
                }
              </div>
              <div class="form-group">
                <label for="sku" class="form-label">SKU<span class="required">*</span></label>
                <input
                  id="sku"
                  formControlName="sku"
                  [class.is-invalid]="invalid('sku')"
                  [attr.aria-invalid]="invalid('sku')"
                  aria-describedby="sku-note"
                  class="form-control"
                  maxlength="64"
                />
                @if (invalid('sku')) {
                  <span id="sku-note" class="form-error">Enter a SKU.</span>
                } @else {
                  <span id="sku-note" class="form-hint"
                    >The code you use for it in your own stock, such as AUR-01.</span
                  >
                }
              </div>
              @if (seller() && !seller()!.canPublish) {
                <div class="notice notice-warning field-wide">
                  {{ seller()!.name }} is not active yet. You can save drafts, but not put them on sale.
                </div>
              }
              <div class="form-group">
                <label for="price" class="form-label">Price<span class="required">*</span></label>
                <input
                  id="price"
                  formControlName="price"
                  [class.is-invalid]="invalid('price')"
                  [attr.aria-invalid]="invalid('price')"
                  aria-describedby="price-note"
                  type="number"
                  min="0.01"
                  step="0.01"
                  class="form-control"
                />
                @if (invalid('price')) {
                  <span id="price-note" class="form-error">Enter a price above zero, with at most two decimals.</span>
                }
              </div>
              <div class="form-group">
                <label for="currency" class="form-label">Currency<span class="required">*</span></label>
                <select
                  id="currency"
                  formControlName="currencyCode"
                  [class.is-invalid]="invalid('currencyCode')"
                  [attr.aria-invalid]="invalid('currencyCode')"
                  aria-describedby="currency-note"
                  class="form-control form-select"
                >
                  @for (c of currencies; track c) {
                    <option [value]="c">{{ c }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label for="low" class="form-label">Warn when stock falls to<span class="required">*</span></label>
                <input
                  id="low"
                  formControlName="lowStockThreshold"
                  [class.is-invalid]="invalid('lowStockThreshold')"
                  [attr.aria-invalid]="invalid('lowStockThreshold')"
                  aria-describedby="low-note"
                  type="number"
                  min="0"
                  step="1"
                  class="form-control"
                />
                @if (invalid('lowStockThreshold')) {
                  <span id="low-note" class="form-error">Enter a whole number, zero or more.</span>
                }
              </div>
            </div>
          </section>
          <div class="form-actions">
            <a [routerLink]="refId ? ['/product/list', refId] : '/product/list'" class="btn btn-secondary">Cancel</a>
            <button type="submit" class="btn btn-primary" [disabled]="saving() || attributesLoading()">
              @if (saving()) {
                <span class="spinner"></span>
              }
              {{ refId ? 'Save changes' : 'Save draft' }}
            </button>
          </div>
        </form>
      }
    </div>
  `,
  styles: [
    `
      .detail { display: flex; flex-direction: column; gap: var(--space-2); min-width: 0; outline: none; animation: riseIn 280ms var(--ease-out) backwards; }
      .detail-head { display: flex; align-items: baseline; gap: var(--space-3); }
      .description { min-height: 64px; }
      .clear { padding: 0; font-size: var(--font-size-xs); border: 0; background: none; color: var(--color-primary); font-family: inherit; cursor: pointer; animation: fadeIn var(--transition-normal); }
      .clear:hover { text-decoration: underline; }
    `,
  ],
})
export class ProductFormComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);

  readonly refId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  readonly currencies = CURRENCIES;
  readonly product = signal<Product | null>(null);
  readonly sellers = signal<ProductSeller[]>([]);
  readonly categories = signal<ProductCategory[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly category = signal('');
  readonly attributes = signal<CategoryAttribute[]>([]);
  readonly attributesLoading = signal(false);
  readonly attributesError = signal('');
  readonly submitted = signal(false);
  /** Choices by attribute. Those of a category left behind stay here, so going back brings them back. */
  private readonly chosen = signal<Record<string, string[]>>({});
  private readonly detailsTouched = signal(false);
  private readonly loadedAttributes = new Map<string, CategoryAttribute[]>();
  private attributesRequest?: Subscription;

  readonly audiences = AUDIENCES;
  readonly audience = signal<Audience | undefined>(undefined);
  /** In all categories together, so going back to one brings its sizes back. */
  private readonly chosenSizes = signal<string[]>([]);
  private readonly sizesTouched = signal(false);
  private readonly place = computed(() => this.categories().find((c) => c.referenceId === this.category()));
  readonly asksAudience = computed(() => this.place()?.productAudience === 'CHOOSE');
  readonly possibleSizes = computed(() => sizeChips(this.place()?.productSizes ?? []));
  readonly sizes = computed(() => (this.place()?.productSizes ?? []).filter((size) => this.chosenSizes().includes(size)));
  /** Units from before the product had sizes. */
  readonly uncounted = computed(() => (this.product()?.sizes?.length ? 0 : (this.product()?.stockQuantity ?? 0)));
  private readonly live = computed(() => this.submitted() && this.product()?.statusCode === 'ACTIVE');
  readonly lacksAudience = computed(() => this.live() && this.asksAudience() && !this.audience());
  readonly lacksSizes = computed(() => this.live() && !!this.possibleSizes().length && !this.sizes().length);

  readonly needed = computed(() => {
    const names = [
      ...(this.asksAudience() && !this.audience() ? ['who it is made for'] : []),
      ...(this.possibleSizes().length && !this.sizes().length ? ['sizes'] : []),
      ...this.attributes().filter((a) => a.required && !this.selectedOf(a).length).map((a) => a.name.toLowerCase()),
    ];
    if (!names.length || this.product()?.statusCode === 'ACTIVE') return '';
    return `Still needed before it goes on sale: ${names.join(', ')}. You can save the draft without.`;
  });

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    description: [''],
    categoryReferenceId: ['', Validators.required],
    sku: ['', [Validators.required, Validators.pattern(/\S/)]],
    sellerPartyReferenceId: ['', Validators.required],
    price: [
      null as number | null,
      [Validators.required, Validators.min(0.01), Validators.max(9999999999), Validators.pattern(/^\d+(\.\d{1,2})?$/)],
    ],
    currencyCode: ['USD'],
    lowStockThreshold: [
      5,
      [Validators.required, Validators.min(0), Validators.max(1000000), Validators.pattern(/^\d+$/)],
    ],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      sellers: this.productService.getSellers(),
      categories: this.productService.getCategories(),
      product: this.refId ? this.productService.getDetail(this.refId) : of(null),
    }).subscribe({
      next: ({ sellers, categories, product }) => {
        this.categories.set(categories.data);
        this.sellers.set(sellers.data);
        const p = product?.data;
        if (p) {
          if (!sellers.data.some((s) => s.partyReferenceId === p.sellerPartyReferenceId)) {
            this.sellers.set([
              ...sellers.data,
              { partyReferenceId: p.sellerPartyReferenceId, name: p.sellerName, canPublish: true },
            ]);
          }
          this.product.set(p);
          this.chosen.set(Object.fromEntries((p.details ?? []).map((d) => [d.attributeReferenceId, d.options.map((o) => o.referenceId)])));
          this.audience.set(p.audienceCode ?? undefined);
          this.chosenSizes.set((p.sizes ?? []).map((z) => z.sizeCode));
          this.form.patchValue({ ...p, description: p.description ?? '' });
          this.form.controls.sellerPartyReferenceId.disable();
          this.setCategory(p.categoryReferenceId);
        } else if (sellers.data.length === 1) {
          this.form.controls.sellerPartyReferenceId.setValue(sellers.data[0].partyReferenceId);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'The form could not be loaded.');
      },
    });
  }

  setCategory(referenceId: string): void {
    this.category.set(referenceId);
    this.form.controls.categoryReferenceId.setValue(referenceId);
    this.loadAttributes();
  }

  loadAttributes(): void {
    const category = this.category();
    this.attributesRequest?.unsubscribe();
    this.attributesError.set('');
    const known = this.loadedAttributes.get(category);
    this.attributes.set(known ?? []);
    this.attributesLoading.set(!!category && !known);
    if (!category || known) return;
    this.attributesRequest = this.productService.getCategoryAttributes(category).subscribe({
      next: (res) => {
        const attributes = this.withCurrentOptions(category, res.data ?? []);
        this.loadedAttributes.set(category, attributes);
        this.attributes.set(attributes);
        this.attributesLoading.set(false);
      },
      error: (err) => {
        this.attributesLoading.set(false);
        // A service that does not know details yet answers 404: then there is nothing to choose.
        if (err?.status !== 404) this.attributesError.set(err?.error?.message || 'The details of this category could not be loaded.');
      },
    });
  }

  /** Options that were switched off later stay visible on the products that have them. */
  private withCurrentOptions(category: string, attributes: CategoryAttribute[]): CategoryAttribute[] {
    const product = this.product();
    if (product?.categoryReferenceId !== category) return attributes;
    return attributes.map((a) => {
      const has = product.details?.find((d) => d.attributeReferenceId === a.referenceId)?.options ?? [];
      const retired = has.filter((o) => !a.options.some((x) => x.referenceId === o.referenceId));
      return retired.length ? { ...a, options: [...a.options, ...retired.map((o) => ({ ...o, activeCode: 'INACTV' }))] } : a;
    });
  }

  /** Only what this category still offers, and one option where only one is allowed. */
  selectedOf(attribute: CategoryAttribute): string[] {
    const chosen = this.chosen()[attribute.referenceId] ?? [];
    const valid = chosen.filter((id) => attribute.options.some((o) => o.referenceId === id));
    return attribute.multiple ? valid : valid.slice(0, 1);
  }

  choose(attribute: CategoryAttribute, optionReferenceIds: string[]): void {
    this.detailsTouched.set(true);
    this.chosen.update((all) => ({ ...all, [attribute.referenceId]: optionReferenceIds }));
  }

  chooseSizes(sizes: string[]): void {
    this.sizesTouched.set(true);
    this.chosenSizes.set(sizes);
  }

  /** Drafts may be incomplete, products on sale may not. */
  missing(attribute: CategoryAttribute): boolean {
    return this.submitted() && this.product()?.statusCode === 'ACTIVE' && attribute.required && !this.selectedOf(attribute).length;
  }

  seller(): ProductSeller | undefined {
    return this.sellers().find((s) => s.partyReferenceId === this.form.getRawValue().sellerPartyReferenceId);
  }

  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  save(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.lacksAudience() || this.lacksSizes() || this.attributes().some((a) => this.missing(a))) {
      this.form.markAllAsTouched();
      setTimeout(() => document.querySelector<HTMLElement>('form .is-invalid')?.focus());
      return;
    }
    const value = this.form.getRawValue();
    const detailsChanged = !this.refId || this.detailsTouched() || value.categoryReferenceId !== this.product()?.categoryReferenceId;
    this.saving.set(true);
    this.productService
      .save({
        ...value,
        price: value.price!,
        referenceId: this.refId || undefined,
        version: this.product()?.version,
        audienceCode: this.asksAudience() ? this.audience() : undefined,
        sizeCodes: !this.refId || this.sizesTouched() || value.categoryReferenceId !== this.product()?.categoryReferenceId ? this.sizes() : undefined,
        // Without the list of details there is nothing safe to send, so the product keeps what it has.
        optionReferenceIds: detailsChanged && !this.attributesError() ? this.attributes().flatMap((a) => this.selectedOf(a)) : undefined,
      })
      .subscribe({
        next: (res) => {
          this.notification.success(this.refId ? `${res.data.name} saved` : `${res.data.name} saved as a draft`);
          this.router.navigate(['/product/list', res.data.referenceId]);
        },
        error: (err) => {
          this.saving.set(false);
          this.notification.error(err?.error?.message || 'The product could not be saved');
        },
      });
  }
}
