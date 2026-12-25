import { Component, input, output, signal, effect, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, Subscription } from 'rxjs';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="search-bar-wrapper">
      <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
  styles: [`
    .search-bar-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      width: 100%;
      max-width: 360px;
    }

    .search-icon {
      position: absolute;
      left: var(--space-3);
      width: 16px;
      height: 16px;
      color: var(--text-muted);
      pointer-events: none;
    }

    .search-input {
      width: 100%;
      padding: 0.55rem 2.25rem 0.55rem 2.25rem;
      font-size: var(--font-size-sm);
      color: var(--text-primary);
      background-color: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      outline: none;
      transition: all var(--transition-fast);

      &::placeholder {
        color: var(--text-muted);
      }

      &:focus {
        border-color: var(--border-focus);
        box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15);
      }
    }

    .clear-btn {
      position: absolute;
      right: var(--space-2);
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      background: transparent;
      border: none;
      color: var(--text-muted);
      border-radius: var(--radius-full);
      cursor: pointer;
      padding: 0;

      svg {
        width: 14px;
        height: 14px;
      }

      &:hover {
        color: var(--text-primary);
        background-color: var(--bg-surface-hover);
      }
    }
  `]
})
export class SearchBarComponent implements OnDestroy {
  readonly placeholder = input<string>('Search...');
  readonly value = input<string>('');
  readonly debounceMs = input<number>(300);
  readonly searchChange = output<string>();

  readonly searchTerm = signal<string>('');
  private readonly searchSubject = new Subject<string>();
  private readonly sub: Subscription;

  constructor() {
    effect(() => {
      this.searchTerm.set(this.value());
    });

    this.sub = this.searchSubject.pipe(
      debounceTime(this.debounceMs()),
      distinctUntilChanged()
    ).subscribe(term => {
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
    this.searchChange.emit('');
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
