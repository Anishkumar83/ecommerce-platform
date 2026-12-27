import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Attribute, ProductCategory } from '../../../core/models/product.models';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { CategoryBranch, categoryTree } from '../catalogue';
import { CategoryDrawerComponent, nextPosition } from './category-drawer.component';

/** Everyone who sells can see the categories. Only staff can change them. */
@Component({
  selector: 'app-product-categories',
  standalone: true,
  imports: [RouterModule, CategoryDrawerComponent, EmptyStateComponent, IconComponent, PageHeaderComponent, SkeletonComponent],
  template: `
    <div class="page">
      <app-page-header title="Categories" subtitle="How products are grouped, in the order customers will see them.">
        @if (expandable().length) {
          <button type="button" class="btn btn-ghost" (click)="toggleAll()">{{ allOpen() ? 'Close all' : 'Open all' }}</button>
        }
        @if (canEdit) {
          <button type="button" class="btn btn-primary" (click)="editing.set('new')"><app-icon name="plus" />Add category</button>
        }
      </app-page-header>
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else if (loading()) {
        <div class="panel panel-body"><app-skeleton [lines]="7" height="2.4rem" gap="16px" /></div>
      } @else if (!tree().length) {
        <div class="panel"><app-empty-state title="No categories yet" description="Products need a category, so add one first." /></div>
      } @else {
        <ul class="panel tree">
          @for (branch of tree(); track branch.category.referenceId) {
            @let c = branch.category;
            @let isOpen = open().has(c.referenceId);
            @let canOpen = branch.children.length || (canEdit && c.activeCode === 'ACTV');
            <li class="branch" [class.open]="isOpen">
              <div class="row" [class.retired]="c.activeCode !== 'ACTV'">
                @if (canOpen) {
                  <button type="button" class="btn-icon chevron" [attr.aria-expanded]="isOpen" [attr.aria-label]="'Subcategories of ' + c.name" (click)="toggle(c.referenceId)">
                    <app-icon name="chevron-right" />
                  </button>
                } @else {
                  <span class="chevron"></span>
                }
                <span class="name">
                  <span class="cell-main">
                    {{ c.name }}
                    @if (c.activeCode !== 'ACTV') {
                      <span class="tag">Retired</span>
                    }
                  </span>
                  <span class="cell-sub">{{ subline(branch) }}</span>
                </span>
                <span class="tags">
                  @for (a of ownDetails(c); track a.id) {
                    <span class="tag" [title]="a.required ? 'Required' : 'Optional'">{{ a.name }}@if (a.required) {<span class="required" aria-label="required">*</span>}</span>
                  }
                </span>
                <a class="count" routerLink="/product/list" [queryParams]="{ category: c.referenceId }">{{ countLabel(total(branch)) }}</a>
                @if (canEdit) {
                  <button type="button" class="btn-icon" title="Edit" [attr.aria-label]="'Edit ' + c.name" (click)="editing.set(c)"><app-icon name="edit" /></button>
                }
              </div>
              @if (isOpen) {
                <ul class="children">
                  @for (sub of branch.children; track sub.referenceId) {
                    <li class="row child" [class.retired]="sub.activeCode !== 'ACTV'" [style.animationDelay.ms]="$index * 25">
                      <span class="name">
                        <span class="cell-main">
                          {{ sub.name }}
                          @if (sub.activeCode !== 'ACTV') {
                            <span class="tag">Retired</span>
                          }
                        </span>
                        @if (sub.description) {
                          <span class="cell-sub">{{ sub.description }}</span>
                        }
                      </span>
                      <span class="tags">
                        @for (a of ownDetails(sub); track a.id) {
                          <span class="tag" [title]="a.required ? 'Required' : 'Optional'">{{ a.name }}@if (a.required) {<span class="required" aria-label="required">*</span>}</span>
                        }
                        @for (a of inheritedDetails(sub, c); track a.id) {
                          <span class="tag inherited" [title]="'From ' + c.name + (a.required ? ', required' : ', optional')">{{ a.name }}@if (a.required) {<span class="required" aria-label="required">*</span>}<span class="sr-only">, from {{ c.name }}</span></span>
                        }
                      </span>
                      <a class="count" routerLink="/product/list" [queryParams]="{ category: sub.referenceId }">{{ countLabel(sub.productCount) }}</a>
                      @if (canEdit) {
                        <button type="button" class="btn-icon" title="Edit" [attr.aria-label]="'Edit ' + sub.name" (click)="editing.set(sub)"><app-icon name="edit" /></button>
                      }
                    </li>
                  }
                  @if (canEdit && c.activeCode === 'ACTV') {
                    <li class="row child add">
                      @if (addingTo() === c.referenceId) {
                        <form class="add-form" (submit)="$event.preventDefault(); addSubcategory(c)">
                          <input
                            #newName
                            class="form-control"
                            maxlength="100"
                            [attr.aria-label]="'New subcategory of ' + c.name"
                            placeholder="Name, then press Enter"
                            (keydown.escape)="addingTo.set('')"
                          />
                          <button type="submit" class="btn btn-secondary" [disabled]="adding()">Add</button>
                          <button type="button" class="btn btn-ghost" (click)="addingTo.set('')">Done</button>
                        </form>
                      } @else {
                        <button type="button" class="btn btn-ghost btn-sm" (click)="startAdding(c.referenceId)"><app-icon name="plus" />Add subcategory to {{ c.name }}</button>
                      }
                    </li>
                  }
                </ul>
              }
            </li>
          }
        </ul>
        @if (hasDetails()) {
          <p class="form-hint legend"><span class="tag">Fabric<span class="required">*</span></span> is required before a product goes on sale. <span class="tag inherited">Colour</span> comes from the main category.</p>
        }
      }
    </div>

    <app-category-drawer [category]="editing()" [categories]="categories()" [attributes]="attributes()" (closed)="editing.set(null)" (saved)="onSaved($event)" />
  `,
  styles: [
    `
      ul { margin: 0; padding: 0; list-style: none; }
      .tree { overflow: hidden; }
      .branch + .branch { border-top: 1px solid var(--border-subtle); }
      .row { display: grid; grid-template-columns: 32px minmax(160px, 1.2fr) minmax(0, 1fr) 110px 32px; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-5) var(--space-3) var(--space-3); transition: background var(--transition-fast), box-shadow var(--transition-fast); }
      .row:not(.add):hover { background: var(--bg-surface-hover); box-shadow: inset 3px 0 0 var(--color-primary); }
      .open > .row { background: var(--bg-subtle); }
      .chevron app-icon { display: block; transition: transform var(--transition-spring); }
      .open > .row .chevron app-icon { transform: rotate(90deg); }
      .retired .name, .retired .tags { opacity: 0.65; }
      .name { min-width: 0; }
      .cell-main .tag { margin-left: var(--space-1); font-weight: 400; }
      .tags { display: flex; flex-wrap: wrap; gap: var(--space-1); }
      .required { color: var(--color-danger); }
      .inherited { border-style: dashed; background: none; color: var(--text-muted); }
      .count { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .children { position: relative; padding: var(--space-1) 0 var(--space-2); }
      /* The branch line that ties subcategories to their category */
      .children::before { content: ''; position: absolute; top: 0; bottom: 26px; left: 28px; width: 1px; background: var(--border-default); transform-origin: top; animation: growY 300ms var(--ease-out); }
      .child { position: relative; grid-template-columns: minmax(160px, 1.2fr) minmax(0, 1fr) 110px 32px; padding-block: var(--space-2); padding-left: 56px; animation: riseIn 240ms var(--ease-out) backwards; }
      .child::before { content: ''; position: absolute; top: 50%; left: 28px; width: 16px; height: 1px; background: var(--border-default); }
      .add { display: block; }
      .add-form { display: flex; gap: var(--space-2); max-width: 460px; animation: fadeIn var(--transition-normal); }
      .legend { max-width: none; }
      @media (max-width: 760px) {
        .row { grid-template-columns: 32px minmax(0, 1fr) auto 32px; row-gap: var(--space-1); }
        .child { grid-template-columns: minmax(0, 1fr) auto 32px; }
        .tags { grid-row: 2; grid-column: 2 / -1; }
        .child .tags { grid-column: 1 / -1; }
        .tags:empty { display: none; }
        .add { padding-left: 48px; }
      }
    `,
  ],
})
export class ProductCategoriesComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);
  private readonly auth = inject(AuthService);

  readonly canEdit = this.auth.hasPermission('PRODUCT_WRITE') && this.auth.hasPermission('PRODUCT_ALL');
  readonly categories = signal<ProductCategory[]>([]);
  readonly attributes = signal<Attribute[] | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly editing = signal<ProductCategory | 'new' | null>(null);
  readonly open = signal<ReadonlySet<string>>(new Set());
  readonly addingTo = signal('');
  readonly adding = signal(false);
  private readonly newName = viewChild<ElementRef<HTMLInputElement>>('newName');

  readonly tree = computed(() => categoryTree(this.categories()));
  readonly expandable = computed(() => this.tree().filter((b) => b.children.length).map((b) => b.category.referenceId));
  readonly allOpen = computed(() => this.expandable().every((id) => this.open().has(id)));
  readonly hasDetails = computed(() => this.categories().some((c) => this.ownDetails(c).length));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.productService.getAttributes().subscribe({ next: (res) => this.attributes.set(res.data ?? []), error: () => this.attributes.set(null) });
    this.refresh();
  }

  /** Without the placeholder, so the tree does not jump after a change. */
  private refresh(): void {
    this.productService.getCategories().subscribe({
      next: (res) => {
        this.categories.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'The categories could not be loaded.');
      },
    });
  }

  toggle(id: string): void {
    this.open.update((open) => {
      const next = new Set(open);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  toggleAll(): void {
    this.open.set(new Set(this.allOpen() ? [] : this.expandable()));
  }

  total({ category, children }: CategoryBranch): number {
    return children.reduce((sum, c) => sum + c.productCount, category.productCount);
  }

  countLabel(count: number): string {
    return `${count} ${count === 1 ? 'product' : 'products'}`;
  }

  subline({ category, children }: CategoryBranch): string {
    if (!children.length) return category.description ?? '';
    const loose = category.productCount ? `. ${this.countLabel(category.productCount)} not in a subcategory yet` : '';
    return children.map((c) => c.name).join(', ') + loose;
  }

  ownDetails(category: ProductCategory) {
    return (category.attributes ?? []).flatMap((link) => {
      const attribute = this.attributes()?.find((a) => a.referenceId === link.attributeReferenceId);
      return attribute?.activeCode === 'ACTV' ? [{ id: attribute.referenceId, name: attribute.name, required: link.required }] : [];
    });
  }

  /** Those of the main category, except where the subcategory has its own rule. */
  inheritedDetails(category: ProductCategory, parent: ProductCategory) {
    return this.ownDetails(parent).filter((a) => !category.attributes?.some((own) => own.attributeReferenceId === a.id));
  }

  startAdding(id: string): void {
    this.addingTo.set(id);
    setTimeout(() => this.newName()?.nativeElement.focus());
  }

  addSubcategory(parent: ProductCategory): void {
    const input = this.newName()?.nativeElement;
    const name = input?.value.trim();
    if (!input || !name || this.adding()) return;
    this.adding.set(true);
    this.productService
      .saveCategory({ name, description: '', sortOrder: nextPosition(this.categories(), parent.referenceId), activeCode: 'ACTV', parentReferenceId: parent.referenceId })
      .subscribe({
        next: (res) => {
          this.adding.set(false);
          this.notification.success(`${res.data.name} added to ${parent.name}`);
          input.value = '';
          input.focus();
          this.refresh();
        },
        error: (err) => {
          this.adding.set(false);
          this.notification.error(err?.error?.message || 'The subcategory could not be added');
        },
      });
  }

  onSaved(category: ProductCategory): void {
    this.editing.set(null);
    if (category.parentReferenceId) this.open.update((open) => new Set(open).add(category.parentReferenceId!));
    this.refresh();
  }
}
