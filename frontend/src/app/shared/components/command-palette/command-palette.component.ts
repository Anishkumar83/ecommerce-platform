import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ApplicationService } from '../../../core/services/application.service';
import { IconComponent } from '../icon/icon.component';

/** Ctrl/Cmd+K: jump to any page in any application the user can open. */
@Component({
  selector: 'app-command-palette',
  standalone: true,
  imports: [IconComponent],
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    @if (isOpen()) {
      <div class="backdrop animate-fade-in" (click)="close()">
        <div class="palette animate-slide-up" role="dialog" aria-modal="true" aria-label="Go to page" (click)="$event.stopPropagation()">
          <div class="field">
            <app-icon name="search" />
            <input
              #box
              type="text"
              placeholder="Go to page"
              aria-label="Go to page"
              [value]="query()"
              (input)="query.set(box.value); index.set(0)"
            />
          </div>
          <ul role="listbox">
            @for (r of results(); track r.route; let i = $index) {
              <li
                role="option"
                [attr.aria-selected]="i === index()"
                (mouseenter)="index.set(i)"
                (click)="go(r.route)"
              >
                <app-icon [name]="r.icon" />
                <span class="name">{{ r.label }}</span>
                <span class="app">{{ r.app }}</span>
              </li>
            } @empty {
              <li class="none">No page matches "{{ query() }}"</li>
            }
          </ul>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .backdrop {
        position: fixed;
        inset: 0;
        z-index: 1090;
        padding: 12vh var(--space-4) 0;
        background: var(--bg-overlay);
      }
      .palette {
        max-width: 560px;
        margin: 0 auto;
        overflow: hidden;
        border: 1px solid var(--border-default);
        border-radius: var(--radius-lg);
        background: var(--bg-surface-elevated);
        box-shadow: var(--shadow-xl);
      }
      .field {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        padding: 0 var(--space-4);
        border-bottom: 1px solid var(--border-default);
        color: var(--text-muted);
      }
      input {
        flex: 1;
        height: 48px;
        border: 0;
        outline: none;
        background: none;
        color: var(--text-primary);
        font: inherit;
        font-size: var(--font-size-md);
      }
      ul {
        max-height: 50vh;
        margin: 0;
        padding: var(--space-2) 0;
        overflow-y: auto;
        list-style: none;
      }
      li {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        height: 40px;
        padding: 0 var(--space-4);
        cursor: pointer;
      }
      li[aria-selected='true'] {
        background: var(--color-primary-light);
      }
      .name {
        flex: 1;
      }
      .app,
      .none {
        color: var(--text-muted);
        font-size: var(--font-size-sm);
      }
      .none {
        cursor: default;
      }
    `,
  ],
})
export class CommandPaletteComponent {
  private readonly appService = inject(ApplicationService);
  private readonly router = inject(Router);
  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');

  readonly isOpen = signal(false);
  readonly query = signal('');
  readonly index = signal(0);

  readonly results = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.appService
      .availableApplications()
      .flatMap((a) =>
        a.navigation.map((n) => ({ label: n.label, icon: n.icon, route: n.route, app: a.name })),
      )
      .filter((r) => !q || `${r.label} ${r.app}`.toLowerCase().includes(q))
      .slice(0, 12);
  });

  constructor() {
    effect(() => this.box()?.nativeElement.focus());
  }

  open(): void {
    this.query.set('');
    this.index.set(0);
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  go(route: string): void {
    this.close();
    this.router.navigateByUrl(route);
  }

  onKey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.isOpen() ? this.close() : this.open();
      return;
    }
    if (!this.isOpen()) return;
    const last = this.results().length - 1;
    if (e.key === 'Escape') this.close();
    else if (e.key === 'ArrowDown') this.index.update((i) => Math.min(i + 1, last));
    else if (e.key === 'ArrowUp') this.index.update((i) => Math.max(i - 1, 0));
    else if (e.key === 'Enter' && this.results()[this.index()]) this.go(this.results()[this.index()].route);
    else return;
    e.preventDefault();
  }
}
