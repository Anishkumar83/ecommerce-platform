import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Attribute, HomeSection, ProductCategory } from '../../../core/models/product.models';
import { NotificationService } from '../../../core/services/notification.service';
import { imageUrl, ProductService } from '../../../core/services/product.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { kindOf, KINDS, move, stateOf, summaryOf } from './home-words';
import { Draft, SectionDrawerComponent } from './section-drawer.component';

/** The front page of the shop, from top to bottom. */
@Component({
  selector: 'app-home-editor',
  standalone: true,
  imports: [DatePipe, RouterLink, ConfirmDialogComponent, EmptyStateComponent, IconComponent, ModalComponent, PageHeaderComponent, SectionDrawerComponent, SkeletonComponent, StatusBadgeComponent],
  template: `
    <div class="page">
      <app-page-header title="Shop front page" subtitle="What customers see first, from top to bottom. Changes show right away.">
        <a routerLink="/product/deals" class="btn btn-secondary">Deals</a>
        <button type="button" class="btn btn-primary" [disabled]="loading()" (click)="adding.set(true)"><app-icon name="plus" />Add section</button>
      </app-page-header>
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert"><span>{{ error() }}</span><button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button></div>
      } @else if (loading()) {
        <div class="panel panel-body"><app-skeleton [lines]="6" height="3.4rem" gap="14px" /></div>
      } @else {
        <ol class="panel">
          @for (s of sections(); track s.referenceId; let i = $index) {
            <li [class.off]="!state(s).shown" [class.drag]="dragged() === i" [class.above]="target() === i && (dragged() ?? 0) > i" [class.below]="target() === i && (dragged() ?? 0) < i"
              draggable="true" (dragstart)="dragged.set(i)" (dragend)="dragged.set(null); target.set(null)" (dragover)="$event.preventDefault(); target.set(i)" (drop)="$event.preventDefault(); dropOn(i)">
              <span class="grip" aria-hidden="true"><app-icon name="drag" /></span>
              @if (s.content.cards?.length) { <span class="stack" aria-hidden="true">@for (c of s.content.cards!.slice(0, 3); track $index) { <img [src]="url(c.imageReferenceId)" alt="" loading="lazy" /> }</span> } @else { <span class="tile" aria-hidden="true"><app-icon [name]="kind(s.kindCode).icon" [size]="20" /></span> }
              <button type="button" class="what" (click)="editing.set(s)">
                <span class="cell-main">{{ s.title || s.content.cards?.[0]?.headline || kind(s.kindCode).label }}</span>
                <span class="cell-sub">{{ s.title || s.content.cards?.[0]?.headline ? kind(s.kindCode).label + ': ' : '' }}{{ summary(s) }}</span>
                @if (s.startsAt || s.endsAt) { <span class="cell-sub">{{ s.startsAt ? 'From ' + (s.startsAt | date: 'd MMM, HH:mm') : 'Now' }}{{ s.endsAt ? ' until ' + (s.endsAt | date: 'd MMM, HH:mm') : '' }}</span> }
              </button>
              <app-status-badge [status]="state(s).badge" [customLabel]="state(s).label" />
              <span class="tools">
                <button type="button" class="btn-icon" [disabled]="busy() || !i" [attr.aria-label]="'Move up: ' + name(s)" (click)="reorder(i, i - 1)"><app-icon name="arrow-up" /></button>
                <button type="button" class="btn-icon" [disabled]="busy() || i === sections().length - 1" [attr.aria-label]="'Move down: ' + name(s)" (click)="reorder(i, i + 1)"><app-icon name="arrow-down" /></button>
                <button type="button" class="btn-icon" [disabled]="busy()" [attr.aria-label]="(s.activeCode === 'ACTV' ? 'Switch off: ' : 'Switch on: ') + name(s)" (click)="toggle(s)"><app-icon [name]="s.activeCode === 'ACTV' ? 'eye' : 'eye-off'" /></button>
                <button type="button" class="btn-icon" [disabled]="busy()" [attr.aria-label]="'Remove: ' + name(s)" (click)="removing.set(s)"><app-icon name="trash" /></button>
              </span>
            </li>
          } @empty { <li><app-empty-state title="The front page is empty" description="Add banners or products to give customers something to look at." /></li> }
        </ol>
      }
    </div>

    <app-modal [isOpen]="adding()" title="What do you want to add?" maxWidth="640px" (close)="adding.set(false)">
      <div class="kinds">
        @for (k of kinds; track k.value) {
          <button type="button" (click)="add(k.value)"><app-icon [name]="k.icon" [size]="22" /><span><span class="cell-main">{{ k.label }}</span><span class="cell-sub">{{ k.explain }}</span></span></button>
        }
      </div>
    </app-modal>
    <app-section-drawer [section]="editing()" [categories]="categories()" [attributes]="attributes()" (closed)="editing.set(null)" (saved)="editing.set(null); load(true)" />
    <app-confirm-dialog [isOpen]="!!removing()" title="Remove this section?" message="It leaves the front page, and its pictures are deleted. To hide it for a while, switch it off instead." confirmText="Remove" [isDanger]="true" [loading]="busy()" (confirm)="remove()" (cancel)="removing.set(null)" />
  `,
  styles: [`
    ol { margin: 0; padding: 0; list-style: none; }
    li { position: relative; display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-5); transition: background var(--transition-fast), opacity var(--transition-fast); animation: riseIn 260ms var(--ease-out) backwards; } li + li { border-top: 1px solid var(--border-subtle); } li:hover { background: var(--bg-surface-hover); }
    .drag { opacity: 0.4; } .above::before, .below::after { content: ''; position: absolute; inset: -2px 0 auto; height: 3px; background: var(--color-primary); } .below::after { inset: auto 0 -2px; }
    .grip { color: var(--text-muted); cursor: grab; } .off .stack, .off .tile, .off .what { opacity: 0.55; }
    .stack { position: relative; flex: none; width: 96px; height: 56px; } .stack img { position: absolute; inset: 0 auto 0 0; width: 84px; height: 56px; object-fit: cover; border-radius: var(--radius-md); border: 2px solid var(--bg-surface); transition: transform var(--transition-spring); } .stack img:nth-child(1) { z-index: 3; } .stack img:nth-child(2) { z-index: 2; transform: translateX(7px) scale(0.93); } .stack img:nth-child(3) { transform: translateX(14px) scale(0.86); } li:hover .stack img:nth-child(2) { transform: translateX(11px) scale(0.93); } li:hover .stack img:nth-child(3) { transform: translateX(22px) scale(0.86); }
    .tile { flex: none; display: grid; place-items: center; width: 96px; height: 56px; border-radius: var(--radius-md); background: var(--color-primary-light); color: var(--color-primary); }
    .what { flex: 1; min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; } .what:hover .cell-main { color: var(--color-primary); }
    .tools { display: flex; }
    .kinds { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: var(--space-2); } .kinds button { display: flex; align-items: flex-start; gap: var(--space-3); padding: var(--space-3); border: 1px solid var(--border-default); border-radius: var(--radius-md); background: var(--bg-surface); color: inherit; font: inherit; text-align: left; cursor: pointer; transition: border-color var(--transition-fast), transform var(--transition-fast); } .kinds button:hover { border-color: var(--color-primary); transform: translateY(-1px); } .kinds app-icon { color: var(--color-primary); }
    @media (max-width: 760px) { li { flex-wrap: wrap; padding-inline: var(--space-4); gap: var(--space-2) var(--space-3); } .grip { display: none; } .what { flex-basis: calc(100% - 112px); } .tools { margin-left: auto; } }
  `],
})
export class HomeEditorComponent implements OnInit {
  private readonly products = inject(ProductService);
  private readonly notification = inject(NotificationService);

  readonly kinds = KINDS;
  readonly kind = kindOf;
  readonly state = stateOf;
  readonly summary = summaryOf;
  readonly url = imageUrl;
  readonly name = (s: HomeSection) => s.title || kindOf(s.kindCode).label;
  readonly sections = signal<HomeSection[]>([]);
  readonly categories = signal<ProductCategory[]>([]);
  readonly attributes = signal<Attribute[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly adding = signal(false);
  readonly editing = signal<Draft | null>(null);
  readonly removing = signal<HomeSection | null>(null);
  readonly dragged = signal<number | null>(null);
  readonly target = signal<number | null>(null);
  readonly shown = computed(() => this.sections().filter((s) => stateOf(s).shown).length);

  ngOnInit(): void {
    this.load();
  }

  load(quietly = false): void {
    if (!quietly) this.loading.set(true);
    this.error.set('');
    forkJoin({ home: this.products.getHome(), categories: this.products.getCategories(), attributes: this.products.getAttributes() }).subscribe({
      next: ({ home, categories, attributes }) => {
        this.sections.set(home.data);
        this.categories.set(categories.data);
        this.attributes.set(attributes.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'The front page could not be loaded.');
      },
    });
  }

  add(kindCode: HomeSection['kindCode']): void {
    const kind = kindOf(kindCode);
    this.adding.set(false);
    this.editing.set({ kindCode, title: kind.title ?? '', content: kind.start });
  }

  dropOn(to: number): void {
    const from = this.dragged();
    this.dragged.set(null);
    this.target.set(null);
    if (from !== null && from !== to && !this.busy()) this.reorder(from, to);
  }

  reorder(from: number, to: number): void {
    const before = this.sections();
    this.sections.set(move(before, from, to));
    this.busy.set(true);
    this.products.orderHome(this.sections().map((s) => s.referenceId)).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.sections.set(res.data);
      },
      error: (err) => {
        this.busy.set(false);
        this.sections.set(before);
        this.notification.error(err?.error?.message || 'The order could not be saved');
      },
    });
  }

  toggle(section: HomeSection): void {
    this.busy.set(true);
    const activeCode = section.activeCode === 'ACTV' ? 'INACTV' : 'ACTV';
    this.products.saveHomeSection({ ...section, activeCode }).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.sections.update((all) => all.map((s) => (s.referenceId === section.referenceId ? res.data : s)));
        this.notification.success(activeCode === 'ACTV' ? 'Customers see it again' : 'Customers no longer see it', this.name(section));
      },
      error: (err) => {
        this.busy.set(false);
        this.notification.error(err?.error?.message || 'The section could not be changed');
      },
    });
  }

  remove(): void {
    const section = this.removing();
    if (!section) return;
    this.busy.set(true);
    this.products.deleteHomeSection(section.referenceId).subscribe({
      next: () => {
        this.busy.set(false);
        this.removing.set(null);
        this.sections.update((all) => all.filter((s) => s.referenceId !== section.referenceId));
      },
      error: (err) => {
        this.busy.set(false);
        this.removing.set(null);
        this.notification.error(err?.error?.message || 'The section could not be removed');
      },
    });
  }
}
