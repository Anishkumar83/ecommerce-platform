import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProductSeller, SellerDelivery } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { STATES } from '../../../shared/india';
import { ChipPickerComponent } from '../chip-picker.component';

/** Splits what was typed or pasted, however it is separated. */
export const readPincodes = (text: string): string[] => [...new Set(text.split(/[\s,;]+/).filter(Boolean))];
const badOnes = (pincodes: string[]) => pincodes.filter((p) => !/^[1-9]\d{1,5}$/.test(p));

/** Where a seller delivers. Customers elsewhere see that a product cannot come to them, and cannot order it. */
@Component({
  selector: 'app-delivery',
  standalone: true,
  imports: [FormsModule, ChipPickerComponent, PageHeaderComponent],
  template: `
    <div class="page">
      <app-page-header title="Delivery areas" subtitle="Where you deliver. Customers anywhere else cannot order, and see why.">
        <button type="submit" form="delivery" class="btn btn-primary" [disabled]="!shown() || saving() || !!problem()">{{ saving() ? 'Saving' : 'Save' }}</button>
      </app-page-header>
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert"><span>{{ error() }}</span><button type="button" class="btn btn-secondary btn-sm" (click)="reload()">Show the latest</button></div>
      }
      @if (sellers().length > 1) {
        <div class="form-group who"><label class="form-label" for="seller">Seller</label>
          <select id="seller" class="form-control form-select" [ngModel]="seller()" (ngModelChange)="choose($event)">@for (s of sellers(); track s.partyReferenceId) { <option [value]="s.partyReferenceId">{{ s.name }}</option> }</select>
        </div>
      }
      @if (nobody()) {
        <div class="notice notice-info">There is no seller to set this up for.</div>
      } @else if (shown()) {
        <form id="delivery" class="grid" (ngSubmit)="save()">
          <section class="panel">
            <div class="panel-head"><h2>States</h2><span class="cell-sub">{{ summary() }}</span></div>
            <div class="panel-body flex flex-col gap-4">
              <div class="modes" role="radiogroup" aria-label="Where you deliver">
                <label class="choice"><input type="radio" name="mode" [checked]="allIndia()" (change)="mode(true)" /><span><b>All of India</b><small>Except the states you pick below</small></span></label>
                <label class="choice"><input type="radio" name="mode" [checked]="!allIndia()" (change)="mode(false)" /><span><b>Only some states</b><small>The ones you pick below</small></span></label>
              </div>
              <app-chip-picker [label]="allIndia() ? 'States you leave out' : 'States you deliver to'" [chips]="chips" [multiple]="true" [selected]="states()" (selectedChange)="states.set($event)" />
            </div>
          </section>
          <section class="panel">
            <div class="panel-head"><h2>Single PIN codes</h2></div>
            <div class="panel-body flex flex-col gap-4">
              <p class="text-muted">These count more than the state. Enter 6 digits for one PIN code, or fewer for all that begin with them: 560 is all of Bengaluru.</p>
              <div class="form-group"><label class="form-label" for="also">Also deliver to</label><textarea id="also" name="also" class="form-control" rows="3" placeholder="600001, 6000" [class.is-invalid]="badAlso().length" [ngModel]="also()" (ngModelChange)="also.set($event)"></textarea></div>
              <div class="form-group"><label class="form-label" for="never">Never deliver to</label><textarea id="never" name="never" class="form-control" rows="3" placeholder="744" [class.is-invalid]="badNever().length" [ngModel]="never()" (ngModelChange)="never.set($event)"></textarea></div>
            </div>
          </section>
          @if (problem()) { <div class="notice notice-warning wide" role="status">{{ problem() }}</div> }
        </form>
      } @else if (!error()) {
        <div class="skeleton" style="height: 320px" aria-busy="true"></div>
      }
    </div>
  `,
  styles: [`
    .who { max-width: 340px; } .grid { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(280px, 1fr); gap: var(--space-5); align-items: start; } .wide { grid-column: 1 / -1; }
    .modes { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); } .choice span { display: grid; } .choice small { color: var(--text-muted); }
    @media (max-width: 1000px) { .grid { grid-template-columns: minmax(0, 1fr); } } @media (max-width: 520px) { .modes { grid-template-columns: 1fr; } }
  `],
})
export class DeliveryComponent implements OnInit {
  private readonly products = inject(ProductService);
  private readonly notification = inject(NotificationService);

  readonly chips = STATES.map((name) => ({ referenceId: name, name }));
  readonly sellers = signal<ProductSeller[]>([]);
  readonly nobody = signal(false);
  readonly seller = signal('');
  readonly shown = signal<SellerDelivery | null>(null);
  readonly allIndia = signal(true);
  readonly states = signal<string[]>([]);
  readonly also = signal('');
  readonly never = signal('');
  readonly saving = signal(false);
  readonly error = signal('');

  readonly badAlso = computed(() => badOnes(readPincodes(this.also())));
  readonly badNever = computed(() => badOnes(readPincodes(this.never())));
  readonly summary = computed(() => {
    const n = this.states().length;
    if (this.allIndia()) return n ? `All of India except ${n === 1 ? this.states()[0] : n + ' states'}` : 'All of India';
    return n === 1 ? `Only ${this.states()[0]}` : `${n} of ${STATES.length} states`;
  });
  /** What keeps this from being saved, in words. */
  readonly problem = computed(() => {
    const bad = [...this.badAlso(), ...this.badNever()];
    if (bad.length) return `Not a PIN code: ${bad.slice(0, 5).join(', ')}`;
    const both = readPincodes(this.also()).filter((p) => readPincodes(this.never()).includes(p));
    if (both.length) return `In both lists: ${both.slice(0, 5).join(', ')}`;
    const nowhere = this.states().length === (this.allIndia() ? STATES.length : 0) && !readPincodes(this.also()).length;
    return nowhere ? 'This leaves no place to deliver to. Pick at least one state or PIN code.' : '';
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.error.set('');
    if (this.seller()) return this.choose(this.seller());
    this.products.getSellers().subscribe({
      next: (res) => {
        this.sellers.set(res.data);
        this.nobody.set(!res.data.length);
        if (res.data.length) this.choose(res.data[0].partyReferenceId);
      },
      error: (err) => this.error.set(err?.error?.message || 'The sellers could not be loaded.'),
    });
  }

  choose(seller: string): void {
    this.seller.set(seller);
    this.shown.set(null);
    this.error.set('');
    this.products.getDelivery(seller).subscribe({
      next: (res) => this.seller() === seller && this.show(res.data),
      error: (err) => this.seller() === seller && this.error.set(err?.error?.message || 'The delivery areas could not be loaded.'),
    });
  }

  /** The picked states mean the opposite now, so start afresh. */
  mode(allIndia: boolean): void {
    this.allIndia.set(allIndia);
    this.states.set([]);
  }

  save(): void {
    const shown = this.shown();
    if (!shown || this.saving() || this.problem()) return;
    this.saving.set(true);
    this.error.set('');
    this.products.saveDelivery({
      sellerPartyReferenceId: shown.sellerPartyReferenceId, version: shown.version, allIndia: this.allIndia(), states: this.states(),
      alsoPincodes: readPincodes(this.also()), neverPincodes: readPincodes(this.never()),
    }).subscribe({
      next: (res) => {
        this.saving.set(false);
        if (this.seller() === shown.sellerPartyReferenceId) this.show(res.data);
        this.notification.success('Customers see it right away', 'Delivery areas saved');
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.message || 'The delivery areas could not be saved.');
      },
    });
  }

  private show(delivery: SellerDelivery): void {
    this.shown.set(delivery);
    this.allIndia.set(delivery.allIndia);
    this.states.set(delivery.states);
    this.also.set(delivery.alsoPincodes.join(', '));
    this.never.set(delivery.neverPincodes.join(', '));
  }
}
