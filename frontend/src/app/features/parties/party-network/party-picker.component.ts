import { Component, computed, DestroyRef, ElementRef, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of, Subject, switchMap } from 'rxjs';
import { PartySummary } from '../../../core/models/party.models';
import { PartyService } from '../../../core/services/party.service';
import { LabelPipe } from '../../../shared/pipes/label.pipe';

/** Find a party by name or reference and pick it from the results. */
@Component({
  selector: 'app-party-picker',
  standalone: true,
  imports: [LabelPipe],
  template: `
    <input
      type="text"
      class="form-control"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      [id]="inputId()"
      [class.is-invalid]="invalid()"
      [readonly]="locked()"
      [placeholder]="placeholder()"
      [value]="text()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="listId()"
      [attr.aria-activedescendant]="open() && results().length ? listId() + '-' + active() : null"
      (input)="onInput($any($event.target).value)"
      (keydown)="onKey($event)"
      (blur)="onBlur()"
    />
    @if (open()) {
      <div #list class="results" role="listbox" [id]="listId()">
        @for (party of results(); track party.referenceId; let i = $index) {
          <div
            class="result"
            role="option"
            [id]="listId() + '-' + i"
            [class.active]="i === active()"
            [attr.aria-selected]="i === active()"
            (pointerdown)="$event.preventDefault()"
            (click)="pick(party)"
          >
            <span class="cell-main">{{ party.displayName }}</span>
            <span class="cell-sub"><span class="ref">{{ party.referenceId }}</span> {{ party.roleCodes[0] | label }}</span>
          </div>
        } @empty {
          <p class="none">{{ failed() ? 'Parties could not be searched. Try again.' : 'No party matches.' }}</p>
        }
      </div>
    }
  `,
  styles: [
    `
      :host { position: relative; display: block; min-width: 0; }
      :host .form-control { width: 100%; max-width: none; }
      .results { position: absolute; z-index: 20; top: calc(100% + 4px); left: 0; min-width: 100%; width: max-content; max-width: 320px; max-height: 232px; overflow-y: auto; border: 1px solid var(--border-default); border-radius: var(--radius-md); background: var(--bg-surface-elevated); box-shadow: var(--shadow-lg); }
      .result { padding: var(--space-2) var(--space-3); cursor: pointer; }
      .result.active, .result:hover { background: var(--bg-surface-active); }
      .none { margin: 0; padding: var(--space-3); color: var(--text-muted); font-size: var(--font-size-sm); }
    `,
  ],
})
export class PartyPickerComponent {
  private readonly partyService = inject(PartyService);

  readonly inputId = input.required<string>();
  /** Reference of the picked party. */
  readonly value = input<string>('');
  /** Name to show for `value`; falls back to the reference. */
  readonly name = input<string>('');
  readonly placeholder = input<string>('Party name or reference');
  readonly ariaLabel = input<string>('');
  readonly locked = input<boolean>(false);
  readonly invalid = input<boolean>(false);
  /** The picked party, or null when the field was cleared. */
  readonly picked = output<PartySummary | null>();

  readonly text = linkedSignal(() => this.name() || this.value());
  readonly results = signal<PartySummary[]>([]);
  readonly open = signal<boolean>(false);
  readonly failed = signal<boolean>(false);
  readonly active = signal<number>(0);
  readonly listId = computed(() => `${this.inputId()}-results`);

  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly typed = new Subject<string>();

  constructor() {
    this.typed
      .pipe(
        debounceTime(200),
        switchMap((query) =>
          query
            ? this.partyService.searchParties({ query, page: 0, size: 8 }).pipe(
                map((res) => ({ items: res.data?.items ?? [], failed: false })),
                catchError(() => of({ items: [] as PartySummary[], failed: true })),
              )
            : of(null),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((found) => {
        this.results.set(found?.items ?? []);
        this.failed.set(!!found?.failed);
        this.active.set(0);
        this.open.set(!!found);
        if (found) setTimeout(() => this.list()?.nativeElement.scrollIntoView({ block: 'nearest' }));
      });
  }

  onInput(text: string): void {
    this.text.set(text);
    this.typed.next(text.trim());
    if (!text.trim() && this.value()) this.picked.emit(null);
  }

  onKey(event: KeyboardEvent): void {
    if (!this.open()) return;
    const last = this.results().length - 1;
    switch (event.key) {
      case 'ArrowDown':
        this.active.update((i) => Math.min(last, i + 1));
        break;
      case 'ArrowUp':
        this.active.update((i) => Math.max(0, i - 1));
        break;
      case 'Enter':
        if (last >= 0) this.pick(this.results()[this.active()]);
        break;
      case 'Escape':
        // Close the list, not the dialog the field may be in.
        event.stopPropagation();
        this.open.set(false);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  onBlur(): void {
    this.typed.next('');
    this.open.set(false);
    this.text.set(this.text().trim() ? this.name() || this.value() : '');
  }

  pick(party: PartySummary): void {
    this.typed.next('');
    this.open.set(false);
    this.text.set(party.displayName);
    this.picked.emit(party);
  }
}
