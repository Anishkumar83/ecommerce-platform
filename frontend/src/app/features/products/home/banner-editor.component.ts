import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { BannerCard, HomeContent, Product, Side } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { imageUrl, ProductService } from '../../../core/services/product.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { shrinkImage } from '../product-images/shrink-image';
import { LINKS, move } from './home-words';
import { ProductPickerComponent } from './product-picker.component';

export interface Choice { referenceId: string; label: string }
const MAX_CARDS = 12;
const SHARP_ENOUGH = 2400;

/** The pictures of a section with their words and links. The one being edited shows as customers will see it. */
@Component({
  selector: 'app-banner-editor',
  standalone: true,
  imports: [FormsModule, IconComponent, ProductPickerComponent],
  template: `
    <div class="strip">
      @for (c of cards(); track $index; let i = $index) {
        <button type="button" [class.on]="at() === i" [attr.aria-pressed]="at() === i" [attr.aria-label]="'Edit picture ' + (i + 1) + (c.headline ? ', ' + c.headline : '')" (click)="at.set(i)"><img [src]="url(c.imageReferenceId)" alt="" /><i>{{ i + 1 }}</i></button>
      }
      @if (cards().length < max) {
        <label class="add" [class.over]="over()" (dragover)="$event.preventDefault(); over.set(true)" (dragleave)="over.set(false)" (drop)="drop($event)">
          <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" multiple [disabled]="!!busy()" (change)="pick($event)" />
          <app-icon name="upload" [size]="20" /><b>{{ busy() || 'Upload' }}</b>
        </label>
      }
    </div>
    <p class="form-hint">{{ tiles() ? 'Best 1200 × 750 pixels or larger, lying.' : 'Best 2000 pixels wide. The middle stays visible when the shape does not fit.' }} JPEG, PNG or WebP. Drop them on Upload, or choose files.</p>

    @if (card(); as c) {
      <figure class="preview" [class.tile]="tiles()" [style.aspect-ratio]="shape()">
        <img [src]="url(c.imageReferenceId)" alt="" [style.object-position]="places[c.focus ?? 'CENTER']" />
        <figcaption [class]="'to-' + (tiles() ? 'BOTTOM' : (c.align ?? 'LEFT'))" [class.dark]="c.ink === 'DARK'">
          @if (c.headline) { <strong>{{ c.headline }}</strong> } @if (c.text) { <span>{{ c.text }}</span> } @if (c.button && !tiles()) { <em>{{ c.button }}</em> }
        </figcaption>
      </figure>
      <div class="bar">
        <button type="button" class="btn btn-secondary btn-sm" [disabled]="at() === 0" (click)="shift(-1)"><app-icon name="arrow-left" />Earlier</button>
        <button type="button" class="btn btn-secondary btn-sm" [disabled]="at() === cards().length - 1" (click)="shift(1)">Later<app-icon name="arrow-right" /></button>
        <label class="btn btn-secondary btn-sm"><input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" [disabled]="!!busy()" (change)="replace($event)" />Change picture</label>
        <button type="button" class="btn btn-danger btn-sm" (click)="remove()"><app-icon name="trash" />Remove</button>
      </div>
      <div class="fields">
        <div class="form-group wide"><label class="form-label" for="headline">Headline</label><input id="headline" name="headline" class="form-control" maxlength="80" [ngModel]="c.headline ?? ''" (ngModelChange)="set({ headline: $event })" /></div>
        <div class="form-group wide"><label class="form-label" for="words">Text</label><input id="words" name="words" class="form-control" maxlength="200" [ngModel]="c.text ?? ''" (ngModelChange)="set({ text: $event })" /></div>
        <div class="form-group"><label class="form-label" for="linkType">Leads to</label>
          <select id="linkType" name="linkType" class="form-control form-select" [ngModel]="c.linkType ?? ''" (ngModelChange)="set({ linkType: $event || undefined, linkTarget: undefined })"><option value="">Nowhere</option>@for (l of links; track l.value) { <option [value]="l.value">{{ l.label }}</option> }</select></div>
        <div class="form-group">
          @switch (c.linkType) {
            @case ('CATEGORY') { <label class="form-label" for="target">Which one</label><select id="target" name="target" class="form-control form-select" [ngModel]="c.linkTarget ?? ''" (ngModelChange)="set({ linkTarget: $event })"><option value="" disabled>Choose</option>@for (o of categories(); track o.referenceId) { <option [value]="o.referenceId">{{ o.label }}</option> }</select> }
            @case ('OPTION') { <label class="form-label" for="target">Which one</label><select id="target" name="target" class="form-control form-select" [ngModel]="c.linkTarget ?? ''" (ngModelChange)="set({ linkTarget: $event })"><option value="" disabled>Choose</option>@for (o of options(); track o.referenceId) { <option [value]="o.referenceId">{{ o.label }}</option> }</select> }
            @case ('SEARCH') { <label class="form-label" for="target">Search for</label><input id="target" name="target" class="form-control" maxlength="100" placeholder="linen" [ngModel]="c.linkTarget ?? ''" (ngModelChange)="set({ linkTarget: $event })" /> }
            @case ('PRODUCT') { <span class="form-label">Which one</span><span class="form-hint">{{ c.linkTarget ? nameOf(c.linkTarget) : 'Find it below' }}</span> }
          }
        </div>
        @if (c.linkType === 'PRODUCT') { <div class="wide"><app-product-picker (picked)="lead($event)" /></div> }
        @if (!tiles()) {
          <div class="form-group"><label class="form-label" for="button">Button</label><input id="button" name="button" class="form-control" maxlength="30" placeholder="Shop now" [ngModel]="c.button ?? ''" (ngModelChange)="set({ button: $event })" />@if (c.button && !c.linkType) { <span class="form-error">Choose where it leads.</span> }</div>
          <div class="form-group"><span class="form-label">Words stand</span><div class="segmented" role="group" aria-label="Words stand">@for (s of sides; track s[0]) { <button type="button" [attr.aria-pressed]="(c.align ?? 'LEFT') === s[0]" (click)="set({ align: s[0] })">{{ s[1] }}</button> }</div></div>
        }
        <div class="form-group"><span class="form-label">Colour of the words</span><div class="segmented" role="group" aria-label="Colour of the words"><button type="button" [attr.aria-pressed]="c.ink !== 'DARK'" (click)="set({ ink: 'LIGHT' })">Light</button><button type="button" [attr.aria-pressed]="c.ink === 'DARK'" (click)="set({ ink: 'DARK' })">Dark</button></div></div>
        <div class="form-group"><span class="form-label">Keep visible on phones</span><div class="segmented" role="group" aria-label="Keep visible on phones">@for (s of sides; track s[0]) { <button type="button" [attr.aria-pressed]="(c.focus ?? 'CENTER') === s[0]" (click)="set({ focus: s[0] })">{{ s[1] }}</button> }</div></div>
        <div class="form-group wide"><label class="form-label" for="alt">What the picture shows</label><input id="alt" name="alt" class="form-control" maxlength="200" [ngModel]="c.alt ?? ''" (ngModelChange)="set({ alt: $event })" /><span class="form-hint">Read out to people who cannot see it. Leave it empty if the words say it all.</span></div>
      </div>
    }
  `,
  styles: [`
    :host { display: grid; gap: var(--space-3); }
    .strip { display: flex; flex-wrap: wrap; gap: var(--space-2); }
    .strip button, .add { position: relative; width: 104px; height: 66px; padding: 0; border: 2px solid transparent; border-radius: var(--radius-md); overflow: hidden; background: var(--bg-inset); cursor: pointer; transition: border-color var(--transition-fast), transform var(--transition-fast); }
    .strip button:hover { transform: translateY(-2px); } .strip .on { border-color: var(--color-primary); } .strip img { width: 100%; height: 100%; object-fit: cover; }
    .strip i { position: absolute; left: 4px; top: 4px; min-width: 18px; border-radius: 9px; background: var(--bg-surface); color: var(--text-primary); font-size: 0.75rem; font-style: normal; line-height: 18px; text-align: center; }
    .add { display: grid; place-content: center; justify-items: center; border: 1.5px dashed var(--border-strong); background: none; color: var(--color-primary); } .add:hover, .over { border-color: var(--color-primary); background: var(--color-primary-light); } .add:focus-within, .bar label:focus-within { box-shadow: var(--focus-ring); }
    .preview { position: relative; width: 100%; max-height: 300px; margin: 0; overflow: hidden; border-radius: var(--radius-md); background: var(--bg-inset); container-type: inline-size; } .preview.tile { width: 300px; }
    .preview img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    figcaption { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 1.6cqw; padding: 5cqw; color: #fff; background: linear-gradient(90deg, rgba(20, 5, 12, 0.66), transparent 68%); }
    figcaption.dark { color: #1d0d14; background: linear-gradient(90deg, rgba(255, 255, 255, 0.78), transparent 68%); } .to-RIGHT { align-items: flex-end; text-align: right; background: linear-gradient(270deg, rgba(20, 5, 12, 0.66), transparent 68%); } .to-CENTER { align-items: center; text-align: center; background: rgba(20, 5, 12, 0.4); }
    .to-RIGHT.dark { background: linear-gradient(270deg, rgba(255, 255, 255, 0.78), transparent 68%); } .to-CENTER.dark { background: rgba(255, 255, 255, 0.55); } .to-BOTTOM { justify-content: flex-end; background: linear-gradient(transparent 45%, rgba(42, 7, 22, 0.82)); } .to-BOTTOM.dark { background: linear-gradient(transparent 45%, rgba(255, 255, 255, 0.88)); } figcaption:empty { background: none; }
    figcaption strong { font: 400 3cqw/1.1 Georgia, serif; } .tile strong { font-size: 7cqw; } figcaption span { max-width: 46cqw; font-size: max(1.2cqw, 11px); } .tile span { max-width: none; } figcaption em { padding: 1.1cqw 2.6cqw; background: #bcd9f5; color: #1d0d14; font-size: max(1.1cqw, 11px); font-style: normal; font-weight: 600; }
    .bar { display: flex; flex-wrap: wrap; gap: var(--space-2); } .bar .btn-danger { margin-left: auto; }
    .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); } .wide { grid-column: 1 / -1; } .segmented { width: fit-content; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    @media (max-width: 620px) { .fields { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class BannerEditorComponent {
  private readonly products = inject(ProductService);
  private readonly notification = inject(NotificationService);

  readonly content = input.required<HomeContent>();
  readonly tiles = input(false);
  readonly categories = input<Choice[]>([]);
  readonly options = input<Choice[]>([]);
  readonly changed = output<BannerCard[]>();

  readonly max = MAX_CARDS;
  readonly links = LINKS;
  readonly sides: [Side, string][] = [['LEFT', 'Left'], ['CENTER', 'Middle'], ['RIGHT', 'Right']];
  readonly places = { LEFT: '0% 50%', CENTER: '50% 50%', RIGHT: '100% 50%' };
  readonly url = imageUrl;
  readonly cards = computed(() => this.content().cards ?? []);
  readonly at = linkedSignal<number, number>({ source: () => this.cards().length, computation: (count, before) => Math.max(0, Math.min(before?.value ?? 0, count - 1)) });
  readonly card = computed(() => this.cards()[this.at()]);
  /** As wide as a usual screen, or as much of it as one banner takes. */
  readonly shape = computed(() => (this.tiles() ? '8 / 5' : `${1440 / (this.content().perView ?? 1)} / ${this.content().height || 480}`));
  private readonly names = signal<Record<string, string>>({});
  readonly nameOf = (ref: string) => (ref in this.names() ? this.names()[ref] : ref);
  /** What is going on, in words. Empty when idle. */
  readonly busy = signal('');
  readonly over = signal(false);

  set(change: Partial<BannerCard>): void {
    this.changed.emit(this.cards().map((c, i) => (i === this.at() ? { ...c, ...change } : c)));
  }

  lead(product: Product): void {
    this.names.update((all) => ({ ...all, [product.referenceId]: product.name }));
    this.set({ linkTarget: product.referenceId });
  }

  shift(by: number): void {
    const from = this.at();
    this.changed.emit(move(this.cards(), from, from + by));
    this.at.set(from + by);
  }

  remove(): void {
    this.changed.emit(this.cards().filter((_, i) => i !== this.at()));
  }

  pick(event: Event): void {
    void this.add(this.filesOf(event));
  }

  drop(event: DragEvent): void {
    event.preventDefault();
    this.over.set(false);
    if (!this.busy()) void this.add(Array.from(event.dataTransfer?.files ?? []));
  }

  async replace(event: Event): Promise<void> {
    const [file] = this.filesOf(event);
    const at = this.at();
    const reference = file && (await this.upload(file, 'Uploading'));
    this.busy.set('');
    if (reference) this.changed.emit(this.cards().map((c, i) => (i === at ? { ...c, imageReferenceId: reference } : c)));
  }

  private async add(files: File[]): Promise<void> {
    const chosen = files.slice(0, MAX_CARDS - this.cards().length);
    if (chosen.length < files.length) this.notification.error(`A section can have at most ${MAX_CARDS} pictures. The rest were left out.`);
    for (const [i, file] of chosen.entries()) {
      const reference = await this.upload(file, `${i + 1} of ${chosen.length}`);
      if (!reference) continue;
      const place = this.cards().length;
      this.changed.emit([...this.cards(), { imageReferenceId: reference, align: 'LEFT', ink: 'LIGHT', focus: 'CENTER' }]);
      this.at.set(place);
    }
    this.busy.set('');
  }

  private filesOf(event: Event): File[] {
    const field = event.target as HTMLInputElement;
    const files = Array.from(field.files ?? []);
    field.value = '';
    return files;
  }

  private async upload(file: File, words: string): Promise<string | null> {
    this.busy.set(words);
    let picture: Blob;
    try {
      picture = await shrinkImage(file, SHARP_ENOUGH);
    } catch {
      this.notification.error(`${file.name} is not a picture this browser can read.`);
      return null;
    }
    try {
      return (await firstValueFrom(this.products.uploadHomeImage(picture))).data;
    } catch (err: any) {
      this.notification.error(err?.error?.message || `${file.name} could not be uploaded.`);
      return null;
    }
  }
}
