import { Component, input, output, signal, effect, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, Subscription } from 'rxjs';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="search-bar-wrapper">
      <svg
        class="search-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
      <input
        type="text"
        class="search-input"
        [placeholder]="placeholder()"
        [ngModel]="searchTerm()"
        (ngModelChange)="onInputChange($event)"
        [attr.aria-label]="placeholder()"
      />
      @if (searchTerm()) {
        <button type="button" class="clear-btn" (click)="clear()" aria-label="Clear search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      }
    </div>
  `,
  styles: [
    `
      :host { display: block; }
      .search-bar-wrapper { position: relative; }
      .search-icon { position: absolute; left: 10px; top: 50%; width: 16px; height: 16px; translate: 0 -50%; color: var(--text-muted); pointer-events: none; }
      .search-input { width: 100%; height: var(--control-height); padding: 0 32px 0 34px; border: 1px solid var(--border-strong); border-radius: var(--radius-md); background: var(--bg-surface); color: var(--text-primary); font: inherit; outline: none; }
      .search-input::placeholder { color: var(--text-muted); }
      .search-input:hover { border-color: var(--border-hover); }
      .search-input:focus { border-color: var(--border-focus); box-shadow: 0 0 0 3px var(--color-primary-light); }
      .clear-btn { position: absolute; right: 6px; top: 50%; translate: 0 -50%; display: grid; place-items: center; width: 24px; height: 24px; padding: 0; border: 0; background: none; color: var(--text-muted); cursor: pointer; }
      .clear-btn svg { width: 14px; height: 14px; }
      .clear-btn:hover { color: var(--text-primary); }
    `,
  ],
})
export class SearchBarComponent implements OnDestroy {
  readonly placeholder = input<string>('Search...');
  readonly value = input<string>('');
  readonly debounceMs = input<number>(300);
  readonly searchChange = output<string>();

  readonly searchTerm = signal<string>('');
  private readonly searchSubject = new Subject<string>();
  private readonly sub: Subscription;
  /** Reset when the parent changes the value, so a cleared term can be searched again. */
  private lastEmitted = '';

  constructor() {
    effect(() => {
      this.searchTerm.set(this.value());
      this.lastEmitted = this.value();
    });

    this.sub = this.searchSubject
      .pipe(debounceTime(this.debounceMs()))
      .subscribe((term) => {
        if (term === this.lastEmitted) return;
        this.lastEmitted = term;
        this.searchChange.emit(term);
      });
  }

  onInputChange(term: string): void {
    this.searchTerm.set(term);
    this.searchSubject.next(term);
  }

  clear(): void {
    this.searchTerm.set('');
    this.searchSubject.next('');
    this.lastEmitted = '';
    this.searchChange.emit('');
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
