import { Component, computed, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Product } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { imageUrl, ProductService } from '../../../core/services/product.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { shrinkImage } from './shrink-image';

const MAX_IMAGES = 8;

/** The pictures customers see. The first one is the main picture. */
@Component({
  selector: 'app-product-images',
  standalone: true,
  imports: [ConfirmDialogComponent, IconComponent],
  template: `
    <section class="panel" aria-label="Pictures">
      <div class="panel-head"><h2>Pictures</h2><span class="cell-sub">{{ images().length }} of {{ max }}</span></div>
      <div class="panel-body">
        <ul class="shelf">
          @for (ref of images(); track ref; let i = $index) {
            <li class="picture">
              <img [src]="url(ref)" [alt]="product().name + ', picture ' + (i + 1)" loading="lazy" />
              @if (i === 0) {
                <span class="main">Main picture</span>
              }
              @if (canEdit()) {
                <span class="tools">
                  @if (i > 0) {
                    <button type="button" class="btn btn-secondary btn-sm" [disabled]="!!busy()" [attr.aria-label]="'Make picture ' + (i + 1) + ' the main picture'" (click)="makeMain(ref)">Make main</button>
                  }
                  <button type="button" class="btn btn-secondary btn-sm" [disabled]="!!busy()" [attr.aria-label]="'Remove picture ' + (i + 1)" (click)="removing.set(ref)"><app-icon name="trash" /></button>
                </span>
              }
            </li>
          }
          @if (canEdit() && images().length < max) {
            <li>
              <label class="drop" [class.over]="over()" (dragover)="$event.preventDefault(); over.set(true)" (dragleave)="over.set(false)" (drop)="onDrop($event)">
                <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" multiple [disabled]="!!busy()" (change)="onPick($event)" />
                <app-icon name="plus" [size]="22" />
                <b>{{ busy() || 'Add pictures' }}</b>
                <span class="cell-sub">Drop them here or choose files. JPEG, PNG or WebP.</span>
              </label>
            </li>
          } @else if (!images().length) {
            <li class="text-muted">No pictures yet.</li>
          }
        </ul>
      </div>
    </section>
    <app-confirm-dialog
      [isOpen]="!!removing()"
      title="Remove this picture?"
      message="Customers stop seeing it right away. To bring it back you have to add it again."
      confirmText="Remove"
      [isDanger]="true"
      [loading]="!!busy()"
      (confirm)="remove()"
      (cancel)="removing.set('')"
    />
  `,
  styles: [
    `
      .shelf { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--space-4); }
      .picture { position: relative; aspect-ratio: 1; border-radius: var(--radius-lg); overflow: hidden; background: var(--bg-inset); }
      .picture img { width: 100%; height: 100%; object-fit: cover; }
      .main { position: absolute; top: var(--space-2); left: var(--space-2); padding: 2px 8px; border-radius: var(--radius-sm); background: var(--bg-surface); font-size: var(--font-size-xs); font-weight: 600; }
      .tools { position: absolute; inset: auto var(--space-2) var(--space-2); display: flex; justify-content: flex-end; gap: var(--space-1); }
      .drop { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; aspect-ratio: 1; padding: var(--space-3); border: 1.5px dashed var(--border-strong); border-radius: var(--radius-lg); text-align: center; color: var(--color-primary); cursor: pointer; transition: background var(--transition-fast), border-color var(--transition-fast); }
      .drop:hover, .drop.over { border-color: var(--color-primary); background: var(--color-primary-light); }
      .drop:focus-within { box-shadow: var(--focus-ring); }
      .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    `,
  ],
})
export class ProductImagesComponent {
  private readonly products = inject(ProductService);
  private readonly notification = inject(NotificationService);

  readonly product = input.required<Product>();
  readonly canEdit = input(false);
  readonly changed = output<Product>();

  readonly max = MAX_IMAGES;
  readonly url = imageUrl;
  readonly images = computed(() => this.product().imageReferences ?? []);
  /** What is going on, in words. Empty when idle. */
  readonly busy = signal('');
  readonly over = signal(false);
  readonly removing = signal('');

  onPick(event: Event): void {
    const field = event.target as HTMLInputElement;
    const files = Array.from(field.files ?? []);
    field.value = '';
    void this.add(files);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.over.set(false);
    if (!this.busy()) void this.add(Array.from(event.dataTransfer?.files ?? []));
  }

  private async add(files: File[]): Promise<void> {
    const room = this.max - this.images().length;
    if (files.length > room) this.notification.error(`There is room for ${room} more. The rest were left out.`);
    const chosen = files.slice(0, room);
    let added = 0;
    for (const [i, file] of chosen.entries()) {
      this.busy.set(`Adding ${i + 1} of ${chosen.length}`);
      let picture: Blob;
      try {
        picture = await shrinkImage(file);
      } catch {
        this.notification.error(`${file.name} is not a picture this browser can read.`);
        continue;
      }
      try {
        this.changed.emit((await firstValueFrom(this.products.uploadImage(this.product().referenceId, picture))).data);
        added++;
      } catch (err: any) {
        this.notification.error(err?.error?.message || `${file.name} could not be added.`);
      }
    }
    this.busy.set('');
    if (added) this.notification.success(added === 1 ? 'Picture added' : `${added} pictures added`);
  }

  async makeMain(ref: string): Promise<void> {
    await this.change(this.products.makeMainImage(this.product().referenceId, ref), 'Main picture changed');
  }

  async remove(): Promise<void> {
    await this.change(this.products.deleteImage(this.product().referenceId, this.removing()), 'Picture removed');
    this.removing.set('');
  }

  private async change(request: ReturnType<ProductService['makeMainImage']>, done: string): Promise<void> {
    this.busy.set('Saving');
    try {
      this.changed.emit((await firstValueFrom(request)).data);
      this.notification.success(done);
    } catch (err: any) {
      this.notification.error(err?.error?.message || 'The pictures could not be changed.');
    }
    this.busy.set('');
  }
}
