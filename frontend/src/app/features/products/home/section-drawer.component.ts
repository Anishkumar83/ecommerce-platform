import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Attribute, HomeContent, HomeSection, Product, ProductCategory, SaveHomeSection } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { categoryPaths } from '../catalogue';
import { ChipPickerComponent } from '../chip-picker.component';
import { ProductThumbComponent } from '../product-thumb.component';
import { BannerEditorComponent, Choice } from './banner-editor.component';
import { fromField, kindOf, move, SOURCES, toField } from './home-words';
import { ProductPickerComponent } from './product-picker.component';

export type Draft = SaveHomeSection;

/** Edits one section of the front page. */
@Component({
  selector: 'app-section-drawer',
  standalone: true,
  imports: [FormsModule, BannerEditorComponent, ChipPickerComponent, DrawerComponent, IconComponent, ProductPickerComponent, ProductThumbComponent],
  template: `
    <app-drawer [isOpen]="!!draft()" [title]="draft() ? (draft()!.referenceId ? 'Edit ' : 'Add ') + kind().label.toLowerCase() : ''" width="min(760px, 100vw)" (close)="closed.emit()">
      @if (draft(); as d) {
        <form id="sectionForm" class="flex flex-col gap-6" (ngSubmit)="save()">
          @if (d.kindCode === 'BANNERS' || d.kindCode === 'TILES') {
            <app-banner-editor [content]="d.content" [tiles]="d.kindCode === 'TILES'" [categories]="categoryChoices()" [options]="optionChoices()" (changed)="set({ cards: $event })" />
          }
          @if (d.kindCode === 'BANNERS') {
            <section aria-labelledby="how">
              <h3 id="how">Size and movement</h3>
              <div class="grid">
                <div class="form-group"><span class="form-label">Width</span><div class="segmented" role="group" aria-label="Width"><button type="button" [attr.aria-pressed]="d.content.width !== 'PAGE'" (click)="set({ width: 'FULL' })">Edge to edge</button><button type="button" [attr.aria-pressed]="d.content.width === 'PAGE'" (click)="set({ width: 'PAGE' })">With margins</button></div></div>
                <div class="form-group"><label class="form-label" for="perView">Side by side</label><div class="slide"><input id="perView" name="perView" type="range" min="1" max="4" step="1" [ngModel]="d.content.perView ?? 1" (ngModelChange)="set({ perView: +$event })" /><output>{{ d.content.perView ?? 1 }}</output></div></div>
                <div class="form-group"><label class="form-label" for="height">Height</label><div class="slide"><input id="height" name="height" type="range" min="240" max="600" step="20" [ngModel]="d.content.height ?? 480" (ngModelChange)="set({ height: +$event })" /><output>{{ d.content.height ?? 480 }} px</output></div><span class="form-hint">Never more than half of the screen, so products stay in sight.</span></div>
                <div class="form-group"><span class="form-label">Movement</span><div class="segmented" role="group" aria-label="Movement"><button type="button" [attr.aria-pressed]="d.content.effect !== 'FADE'" (click)="set({ effect: 'SLIDE' })">Slide</button><button type="button" [disabled]="(d.content.perView ?? 1) > 1" [attr.aria-pressed]="d.content.effect === 'FADE'" (click)="set({ effect: 'FADE' })">Fade</button></div></div>
                <label class="choice"><input type="checkbox" name="autoplay" [ngModel]="!!d.content.autoplay" (ngModelChange)="set({ autoplay: $event })" /><span><span class="cell-main">Move on by itself</span><span class="cell-sub">Stops while somebody points at it, and for people who asked their device for less movement.</span></span></label>
                <div class="form-group"><label class="form-label" for="seconds">Speed</label><div class="slide"><input id="seconds" name="seconds" type="range" min="2" max="15" step="0.5" [disabled]="!d.content.autoplay" [ngModel]="d.content.seconds ?? 6" (ngModelChange)="set({ seconds: +$event })" /><output>{{ d.content.seconds ?? 6 }} s</output></div><span class="form-hint">How long each banner stays. {{ (d.content.seconds ?? 6) < 4 && d.content.autoplay ? 'That is short for reading the words.' : '' }}</span></div>
              </div>
            </section>
          }
          @if (d.kindCode === 'TILES') {
            <div class="form-group"><label class="form-label" for="row">Tiles in a row</label><div class="slide"><input id="row" name="row" type="range" min="2" max="6" step="1" [ngModel]="d.content.perView ?? 4" (ngModelChange)="set({ perView: +$event })" /><output>{{ d.content.perView ?? 4 }}</output></div><span class="form-hint">Phones show two.</span></div>
          }
          @if (d.kindCode !== 'BANNERS' && d.kindCode !== 'STORIES' && d.kindCode !== 'PROMISES' && d.kindCode !== 'GLANCE') {
            <div class="grid">
              <div class="form-group"><label class="form-label" for="title">Title</label><input id="title" name="title" class="form-control" maxlength="150" [placeholder]="d.kindCode === 'PRODUCTS' ? 'Deals of the day' : ''" [ngModel]="d.title ?? ''" (ngModelChange)="change({ title: $event })" /></div>
              @if (d.kindCode === 'PRODUCTS' || d.kindCode === 'TILES') { <div class="form-group"><label class="form-label" for="subtitle">Line below it</label><input id="subtitle" name="subtitle" class="form-control" maxlength="300" [ngModel]="d.subtitle ?? ''" (ngModelChange)="change({ subtitle: $event })" /></div> }
            </div>
          }
          @if (d.kindCode === 'PRODUCTS') {
            <fieldset>
              <legend class="form-label">Which products?</legend>
              <div class="sources">
                @for (s of sources; track s.value) {
                  <label class="choice"><input type="radio" name="source" [value]="s.value" [ngModel]="d.content.source" (ngModelChange)="set({ source: $event })" /><span><span class="cell-main">{{ s.label }}</span><span class="cell-sub">{{ s.explain }}</span></span></label>
                }
              </div>
            </fieldset>
            @switch (d.content.source) {
              @case ('CATEGORY') { <div class="form-group"><label class="form-label" for="category">Category</label><select id="category" name="category" class="form-control form-select" [ngModel]="d.content.categoryReferenceId ?? ''" (ngModelChange)="set({ categoryReferenceId: $event })"><option value="" disabled>Choose</option>@for (o of categoryChoices(); track o.referenceId) { <option [value]="o.referenceId">{{ o.label }}</option> }</select></div> }
              @case ('OPTION') { <div class="form-group"><label class="form-label" for="option">Occasion or detail</label><select id="option" name="option" class="form-control form-select" [ngModel]="d.content.optionReferenceId ?? ''" (ngModelChange)="set({ optionReferenceId: $event })"><option value="" disabled>Choose</option>@for (o of optionChoices(); track o.referenceId) { <option [value]="o.referenceId">{{ o.label }}</option> }</select><span class="form-hint">You add more occasions under Product details, and sellers tag their products with them.</span></div> }
              @case ('PICKED') {
                <div class="form-group">
                  <span class="form-label">Your products</span>
                  <ol class="picked">
                    @for (ref of d.content.productReferenceIds ?? []; track ref; let i = $index) {
                      <li><app-product-thumb [image]="known()[ref]?.imageReferences?.[0] ?? null" [size]="36" /><span class="cell-main">{{ known()[ref]?.name ?? ref }}</span>
                        <button type="button" class="btn-icon" [disabled]="!i" [attr.aria-label]="'Move up: ' + (known()[ref]?.name ?? ref)" (click)="set({ productReferenceIds: moved(i, i - 1) })"><app-icon name="arrow-up" /></button>
                        <button type="button" class="btn-icon" [attr.aria-label]="'Take out: ' + (known()[ref]?.name ?? ref)" (click)="set({ productReferenceIds: d.content.productReferenceIds!.filter(same(ref)) })"><app-icon name="x" /></button></li>
                    }
                  </ol>
                  <app-product-picker [taken]="d.content.productReferenceIds ?? []" (picked)="take($event)" />
                </div>
              }
            }
            <div class="grid">
              @if (d.content.source !== 'PICKED') { <div class="form-group"><label class="form-label" for="count">How many at most</label><div class="slide"><input id="count" name="count" type="range" min="2" max="24" step="1" [ngModel]="d.content.count ?? 8" (ngModelChange)="set({ count: +$event })" /><output>{{ d.content.count ?? 8 }}</output></div></div> }
              <div class="form-group"><span class="form-label">Layout</span><div class="segmented" role="group" aria-label="Layout"><button type="button" [attr.aria-pressed]="d.content.layout !== 'GRID'" (click)="set({ layout: 'RAIL' })">Slide sideways</button><button type="button" [attr.aria-pressed]="d.content.layout === 'GRID'" (click)="set({ layout: 'GRID' })">Show all</button></div></div>
            </div>
          }
          @if (d.kindCode === 'CATEGORIES') {
            <div class="form-group"><span class="form-label">Which categories?</span><app-chip-picker label="Categories" [multiple]="true" [chips]="mains()" [selected]="d.content.categoryReferenceIds ?? []" (selectedChange)="set({ categoryReferenceIds: $event })" /><span class="form-hint">They appear in the order you press them. Choose none to show all.</span></div>
          }
          @if (kind().value === 'STORIES' || kind().value === 'PROMISES' || kind().value === 'GLANCE') { <p>{{ kind().explain }} It fills itself, so there is nothing to choose.</p> }
          <section aria-labelledby="when">
            <h3 id="when">When customers see it</h3>
            <div class="grid">
              <div class="form-group"><label class="form-label" for="starts">From</label><input id="starts" name="starts" type="datetime-local" class="form-control" [ngModel]="field(d.startsAt)" (ngModelChange)="change({ startsAt: time($event) })" /><span class="form-hint">Empty: right away.</span></div>
              <div class="form-group"><label class="form-label" for="ends">Until</label><input id="ends" name="ends" type="datetime-local" class="form-control" [ngModel]="field(d.endsAt)" (ngModelChange)="change({ endsAt: time($event) })" /><span class="form-hint">Empty: until you switch it off.</span></div>
            </div>
          </section>
          @if (error()) { <div class="notice notice-danger" role="alert">{{ error() }}</div> }
        </form>
      }
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cancel</button>
        <button type="submit" form="sectionForm" class="btn btn-primary" [disabled]="saving()">Save</button>
      </ng-container>
    </app-drawer>
  `,
  styles: [`
    h3 { margin: 0 0 var(--space-3); font-size: var(--font-size-md); } fieldset { margin: 0; padding: 0; border: 0; } legend { padding: 0; margin-bottom: var(--space-2); } p { margin: 0; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: var(--space-4) var(--space-6); align-items: start; } .segmented { width: fit-content; }
    .slide { display: flex; align-items: center; gap: var(--space-3); height: 36px; } .slide input { flex: 1; accent-color: var(--color-primary); } output { min-width: 58px; font-weight: 620; font-variant-numeric: tabular-nums; text-align: right; }
    .sources { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: var(--space-2); }
    .picked { display: grid; gap: 2px; margin: 0 0 var(--space-3); padding: 0; list-style: none; } .picked li { display: flex; align-items: center; gap: var(--space-3); padding: 4px; border-radius: var(--radius-md); background: var(--bg-subtle); } .picked .cell-main { flex: 1; min-width: 0; }
  `],
})
export class SectionDrawerComponent {
  private readonly products = inject(ProductService);
  private readonly notification = inject(NotificationService);

  /** The section to edit. Without a reference it is a new one. */
  readonly section = input<Draft | null>(null);
  readonly categories = input<ProductCategory[]>([]);
  readonly attributes = input<Attribute[]>([]);
  readonly closed = output<void>();
  readonly saved = output<HomeSection>();

  readonly draft = signal<Draft | null>(null);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly known = signal<Record<string, Product>>({});
  readonly sources = SOURCES;
  readonly field = toField;
  readonly time = fromField;
  readonly same = (ref: string) => (other: string) => other !== ref;
  readonly kind = computed(() => kindOf(this.draft()?.kindCode ?? 'BANNERS'));
  private readonly used = computed(() => this.categories().filter((c) => c.activeCode === 'ACTV'));
  readonly categoryChoices = computed<Choice[]>(() => categoryPaths(this.used()));
  readonly mains = computed(() => this.used().filter((c) => !c.parentReferenceId).map(({ referenceId, name }) => ({ referenceId, name })));
  /** Occasions first: that is what front pages are mostly about. */
  readonly optionChoices = computed<Choice[]>(() =>
    this.attributes().filter((a) => a.activeCode === 'ACTV').sort((a, b) => Number(/occasion/i.test(b.name)) - Number(/occasion/i.test(a.name)))
      .flatMap((a) => a.options.filter((o) => o.activeCode === 'ACTV').map((o) => ({ referenceId: o.referenceId, label: `${a.name}: ${o.name}` }))),
  );

  constructor() {
    effect(() => {
      const section = this.section();
      untracked(() => {
        this.draft.set(section ? structuredClone(section) : null);
        this.error.set('');
        (section?.content.productReferenceIds ?? []).filter((ref) => !this.known()[ref]).forEach((ref) =>
          this.products.getDetail(ref).subscribe({ next: (res) => this.known.update((all) => ({ ...all, [ref]: res.data })), error: () => undefined }),
        );
      });
    });
  }

  change(change: Partial<Draft>): void {
    this.draft.update((d) => (d ? { ...d, ...change } : d));
  }

  set(change: Partial<HomeContent>): void {
    this.draft.update((d) => {
      if (!d) return d;
      const content = { ...d.content, ...change };
      if ((content.perView ?? 1) > 1 && d.kindCode === 'BANNERS') content.effect = 'SLIDE'; // Several at once cannot fade into each other.
      return { ...d, content };
    });
  }

  moved(from: number, to: number): string[] {
    return move(this.draft()?.content.productReferenceIds ?? [], from, to);
  }

  take(product: Product): void {
    this.known.update((all) => ({ ...all, [product.referenceId]: product }));
    this.set({ productReferenceIds: [...(this.draft()?.content.productReferenceIds ?? []), product.referenceId] });
  }

  save(): void {
    const draft = this.draft();
    if (!draft || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.products.saveHomeSection(draft).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.notification.success('Customers see it as soon as they open the front page', `${kindOf(res.data.kindCode).label} saved`);
        this.saved.emit(res.data);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.message || 'The section could not be saved.');
      },
    });
  }
}
