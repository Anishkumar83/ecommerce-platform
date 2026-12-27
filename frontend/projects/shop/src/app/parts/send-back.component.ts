import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { NewReturn, Order, OrderLine, problem, ProductSize, RETURN_REASONS, sizeName } from '../core/models';
import { ShopService } from '../core/shop.service';
import { PictureComponent } from './product-picture.component';
import { QuantityComponent } from './quantity.component';

/** Choose what goes back, and whether for money or another size. */
@Component({
  selector: 'shop-send-back',
  imports: [CurrencyPipe, PictureComponent, QuantityComponent],
  template: `
    <h2>Send something back</h2>
    <div class="segmented" role="group" aria-label="What would you like?">
      <button type="button" [attr.aria-pressed]="kind() === 'EXCHANGE'" [disabled]="!sized().length" (click)="kind.set('EXCHANGE')">Another size</button>
      <button type="button" [attr.aria-pressed]="kind() === 'RETURN'" (click)="kind.set('RETURN')">My money back</button>
    </div>
    <ul class="lines">
      @for (line of offered(); track key(line)) {
        <li [class.on]="chosen()[key(line)]">
          <label>
            <input type="checkbox" [checked]="!!chosen()[key(line)]" (change)="choose(line, $any($event.target).checked ? 1 : 0)" />
            <shop-picture [image]="line.imageReferenceId" />
            <span>{{ line.productName }}@if (line.sizeCode) { <small>Size {{ name(line.sizeCode) }}</small> }</span>
          </label>
          @if (chosen()[key(line)]; as units) {
            <div class="how">
              @if (line.returnable! > 1) { <shop-quantity [value]="units" [max]="line.returnable!" [of]="line.productName" (changed)="choose(line, $event)" /> }
              @if (kind() === 'EXCHANGE') {
                <label class="to">New size
                  <select class="form-control form-select" [attr.aria-label]="'New size for ' + line.productName" (change)="want(line, $any($event.target).value)">
                    <option value="">Choose</option>
                    @for (s of sizesOf(line); track s.sizeCode) {
                      @if (s.sizeCode !== line.sizeCode) { <option [value]="s.sizeCode" [selected]="s.sizeCode === wanted()[key(line)]" [disabled]="s.maxQuantity < units">{{ name(s.sizeCode) }}{{ s.maxQuantity < units ? ', sold out' : '' }}</option> }
                    }
                  </select>
                </label>
              }
            </div>
          }
        </li>
      }
    </ul>
    <div class="form-group">
      <label class="form-label" for="why">Why?</label>
      <select #why class="form-control form-select" id="why" (change)="reason.set(why.value)"><option value="">Choose a reason</option>@for (r of reasons; track r[0]) { <option [value]="r[0]">{{ r[1] }}</option> }</select>
    </div>
    <div class="form-group">
      <label class="form-label" for="more">Anything the seller should know?</label>
      <textarea #more class="form-control" id="more" rows="2" maxlength="500"></textarea>
    </div>
    <p>{{ kind() === 'RETURN' ? 'Wait for the seller to agree before you send it. You get your money back once it has arrived.' : 'The seller sets the new size aside for you and sends it as soon as yours has arrived. You pay nothing.' }}</p>
    @if (kind() === 'RETURN' && worth()) { <p class="worth"><span>You get back</span><b class="price">{{ worth() | currency: order().currencyCode : 'symbol' : '1.0-2' }}</b></p> }
    @if (error()) { <div class="notice notice-danger" role="alert">{{ error() }}</div> }
    <div class="act">
      <button type="button" class="btn btn-primary btn-lg" [disabled]="busy()" (click)="send(more.value)">{{ kind() === 'RETURN' ? 'Ask to send it back' : 'Ask for the new size' }}</button>
      <button type="button" class="btn btn-secondary btn-lg" [disabled]="busy()" (click)="closed.emit()">Keep everything</button>
    </div>
  `,
  styles: [
    `
      :host { display: grid; gap: var(--space-4); padding: var(--space-5); background: var(--bg-inset); animation: unfold 620ms var(--drape); }
      @keyframes unfold { from { clip-path: inset(0 0 100%); } to { clip-path: inset(0); } }
      .segmented { background: var(--bg-surface); } .segmented button { flex: 1; min-height: 42px; padding-inline: var(--space-4); font-size: var(--font-size-md); } .segmented button:disabled { color: var(--text-muted); cursor: default; }
      li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3) var(--space-6); padding: var(--space-3); border-bottom: 1px solid var(--border-default); transition: background 260ms; }
      li.on { background: var(--bg-surface); }
      li > label { display: flex; align-items: center; gap: var(--space-4); min-width: 0; flex: 1 1 260px; cursor: pointer; }
      input[type='checkbox'] { flex: none; width: 18px; height: 18px; accent-color: var(--color-primary); }
      shop-picture { flex: none; width: 44px; } small { display: block; color: var(--text-muted); font-size: var(--font-size-sm); }
      .how { display: flex; align-items: center; gap: var(--space-4); animation: come 380ms var(--swift); }
      @keyframes come { from { opacity: 0; transform: translateX(24px); } }
      .to { display: flex; align-items: center; gap: var(--space-3); white-space: nowrap; } .to select { width: 150px; }
      textarea { height: auto; padding-block: 12px; }
      .worth { display: flex; align-items: baseline; justify-content: space-between; max-width: none; padding-top: var(--space-4); border-top: 1px solid var(--border-default); } .worth b { font: 400 1.4rem/1.1 var(--font-display); }
      .act { display: flex; flex-wrap: wrap; gap: var(--space-3); }
      @media (max-width: 640px) { :host { padding: var(--space-5) var(--space-4); margin-inline: calc(-1 * var(--space-4)); } .act .btn { flex: 1 1 100%; } }
    `,
  ],
})
export class SendBackComponent {
  private readonly shop = inject(ShopService);
  readonly order = input.required<Order>();
  readonly closed = output<void>();
  readonly sent = output<void>();

  readonly reasons = RETURN_REASONS;
  readonly name = sizeName;
  readonly sizesOf = (line: OrderLine): ProductSize[] => this.sizes()[line.productReferenceId] ?? [];
  readonly key = (line: OrderLine) => `${line.productReferenceId} ${line.sizeCode ?? ''}`;
  readonly kind = signal<'RETURN' | 'EXCHANGE'>('EXCHANGE');
  readonly chosen = signal<Record<string, number>>({});
  readonly wanted = signal<Record<string, string>>({});
  readonly sizes = signal<Record<string, ProductSize[]>>({});
  readonly reason = signal('');
  readonly busy = signal(false);
  readonly error = signal('');

  private readonly open = computed(() => this.order().lines.filter((l) => l.returnable));
  readonly sized = computed(() => this.open().filter((l) => l.sizeCode && l.sizeCode !== 'ONE'));
  readonly offered = computed(() => (this.kind() === 'EXCHANGE' ? this.sized() : this.open()));
  private readonly picked = computed(() => this.offered().filter((l) => this.chosen()[this.key(l)]));
  readonly worth = computed(() => this.picked().reduce((cents, l) => cents + Math.round(l.unitPrice * 100) * this.chosen()[this.key(l)], 0) / 100);

  constructor() {
    effect(() => {
      const sized = this.sized();
      const open = this.open();
      untracked(() => {
        if (!sized.length) this.kind.set('RETURN');
        // With one thing in the order, there is nothing to think about.
        if (open.length === 1) this.choose(open[0], 1);
        if (!sized.length) return;
        this.shop.products([...new Set(sized.map((l) => l.productReferenceId))]).subscribe({
          next: (products) => this.sizes.set(Object.fromEntries(products.map((p) => [p.referenceId, p.sizes ?? []]))),
          error: () => this.error.set('The sizes did not load. You can still ask for your money back.'),
        });
      });
    });
  }

  choose(line: OrderLine, units: number): void {
    this.chosen.update((all) => ({ ...all, [this.key(line)]: units }));
  }

  want(line: OrderLine, size: string): void {
    this.wanted.update((all) => ({ ...all, [this.key(line)]: size }));
  }

  send(note: string): void {
    if (this.busy()) return;
    const exchange = this.kind() === 'EXCHANGE';
    const picked = this.picked();
    const missing = !picked.length ? 'Choose what you want to send back.' : exchange && picked.some((l) => !this.wanted()[this.key(l)]) ? 'Choose the new size.' : !this.reason() ? 'Choose a reason.' : '';
    this.error.set(missing);
    if (missing) return;
    const request: NewReturn = {
      orderReferenceId: this.order().referenceId, kindCode: this.kind(), reasonCode: this.reason(), note: note.trim() || null,
      lines: picked.map((l) => ({
        productReferenceId: l.productReferenceId, sizeCode: l.sizeCode ?? null, quantity: this.chosen()[this.key(l)],
        ...(exchange ? { newSizeCode: this.wanted()[this.key(l)] } : {}),
      })),
    };
    this.busy.set(true);
    this.shop.sendBack(request).subscribe({
      next: () => this.sent.emit(),
      error: (err) => {
        this.busy.set(false);
        this.error.set(problem(err, 'That did not work. Check your connection and try again.'));
      },
    });
  }
}
