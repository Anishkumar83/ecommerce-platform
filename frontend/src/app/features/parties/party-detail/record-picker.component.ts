import { Component, input, output, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';

export interface PickerRecord {
  id: string;
  name: string;
  detail: string;
}

/** Search for a record by name and choose one, so nobody has to paste reference IDs. */
@Component({
  selector: 'app-record-picker',
  standalone: true,
  imports: [SearchBarComponent],
  template: `
    <fieldset>
      <legend class="form-label">{{ label() }}<span class="required">*</span></legend>
      <app-search-bar [placeholder]="placeholder()" [value]="term()" (searchChange)="find($event)" />
      <div class="results" aria-live="polite">
        @if (failed()) {
          <span class="form-error">The search did not work. Type again to retry.</span>
        } @else {
          @for (record of results(); track record.id) {
            <label class="choice">
              <input type="radio" [name]="'pick-' + label()" [value]="record.id" (change)="picked.emit(record)" />
              <span>
                <span class="cell-main">{{ record.name }}</span>
                <span class="cell-sub">{{ record.detail }}</span>
              </span>
            </label>
          } @empty {
            @if (searched()) {
              <span class="form-hint">Nothing matches “{{ term() }}”.</span>
            }
          }
        }
      </div>
    </fieldset>
  `,
  styles: [
    `
      fieldset {
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
      }
      legend {
        margin-bottom: 6px;
        padding: 0;
      }
      .results {
        display: grid;
        gap: var(--space-2);
        margin-top: var(--space-2);
      }
      .choice {
        padding-block: var(--space-2);
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class RecordPickerComponent {
  readonly label = input.required<string>();
  readonly placeholder = input.required<string>();
  readonly search = input.required<(term: string) => Observable<PickerRecord[]>>();
  /** Emits null when a new search drops the earlier choice. */
  readonly picked = output<PickerRecord | null>();

  readonly term = signal('');
  readonly results = signal<PickerRecord[]>([]);
  readonly searched = signal(false);
  readonly failed = signal(false);

  find(term: string): void {
    this.term.set(term);
    this.picked.emit(null);
    this.results.set([]);
    this.searched.set(false);
    this.failed.set(false);
    if (!term.trim()) return;

    this.search()(term.trim()).subscribe({
      next: (records) => {
        if (term !== this.term()) return;
        this.results.set(records);
        this.searched.set(true);
      },
      error: () => {
        if (term === this.term()) this.failed.set(true);
      },
    });
  }
}
