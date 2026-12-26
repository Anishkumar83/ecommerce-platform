import { Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of, Subject, switchMap } from 'rxjs';
import { UserResponse } from '../../../core/models/identity.models';
import { UserService } from '../../../core/services/user.service';

type Lookup = { term: string; users: UserResponse[]; failed: boolean };

/** Finds one user by username, email or reference, with suggestions while typing. */
@Component({
  selector: 'app-user-filter',
  standalone: true,
  template: `
    <input
      type="search"
      class="form-control"
      style="width: 100%; max-width: none"
      list="user-filter-options"
      placeholder="Username, email or reference"
      aria-label="User"
      autocomplete="off"
      spellcheck="false"
      [value]="text()"
      (input)="onInput($any($event.target).value)"
      (keydown.enter)="pickFirst()"
      (blur)="onBlur()"
    />
    <datalist id="user-filter-options">
      @for (option of options(); track option.referenceId) {
        <option [value]="option.username">{{ option.email }}</option>
      }
    </datalist>
    @if (message()) {
      <span class="form-error message" role="status">{{ message() }}</span>
    }
  `,
  styles: [
    `
      :host { position: relative; display: block; flex: 0 1 320px; min-width: 180px; }
      .message { position: absolute; top: 50%; right: 34px; translate: 0 -50%; pointer-events: none; }
    `,
  ],
})
export class UserFilterComponent {
  private readonly userService = inject(UserService);

  readonly user = input<UserResponse | null>(null);
  /** The chosen user, or null when the field is emptied. */
  readonly userChange = output<UserResponse | null>();

  readonly text = linkedSignal(() => this.user()?.username ?? '');
  readonly options = signal<UserResponse[]>([]);
  readonly message = signal<string>('');
  /** Enter was pressed before the results arrived. */
  private pickWhenReady = false;
  private readonly terms = new Subject<string>();

  constructor() {
    this.terms
      .pipe(
        debounceTime(250),
        switchMap((term) => this.lookup(term)),
        takeUntilDestroyed(),
      )
      .subscribe(({ term, users, failed }) => {
        // The field may have been cleared or a suggestion picked while the search ran.
        if (term !== this.text().trim()) return;
        this.options.set(users);
        this.message.set(failed ? 'Users could not be searched' : users.length ? '' : 'No user matches');
        if (!this.pickExact(term) && this.pickWhenReady && users[0]) this.pick(users[0]);
        this.pickWhenReady = false;
      });
  }

  onInput(value: string): void {
    const term = value.trim();
    if (this.pickExact(term)) return;
    this.text.set(value);
    this.message.set('');
    this.options.set([]);
    this.pickWhenReady = false;
    if (!term) {
      this.userChange.emit(null);
    } else {
      this.terms.next(term);
    }
  }

  /** Leaving a failed search puts back the user whose rows are on screen. */
  onBlur(): void {
    if (!this.message()) return;
    this.message.set('');
    this.text.set(this.user()?.username ?? '');
  }

  pickFirst(): void {
    const first = this.options()[0];
    if (first) this.pick(first);
    else this.pickWhenReady = true;
  }

  private pickExact(term: string): boolean {
    const wanted = term.toLowerCase();
    const match = this.options().find((u) =>
      [u.username, u.email, u.referenceId].some((value) => value?.toLowerCase() === wanted),
    );
    if (match) this.pick(match);
    return !!match;
  }

  private pick(user: UserResponse): void {
    this.text.set(user.username);
    if (user.referenceId !== this.user()?.referenceId) this.userChange.emit(user);
  }

  private lookup(term: string) {
    // User search covers username and email only; references need the detail call.
    if (/^USR\d/i.test(term)) {
      return this.userService.getUserDetail({ referenceId: term.toUpperCase() }).pipe(
        map((res): Lookup => ({ term, users: res.data ? [res.data] : [], failed: false })),
        catchError((err) => of<Lookup>({ term, users: [], failed: err?.status !== 404 })),
      );
    }
    return this.userService.searchUsers({ searchText: term, size: 10 }).pipe(
      map((res): Lookup => ({ term, users: res.data?.items ?? [], failed: false })),
      catchError(() => of<Lookup>({ term, users: [], failed: true })),
    );
  }
}
