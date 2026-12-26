import { Injectable, signal } from '@angular/core';

/** What lies on top of the page: the bag, or the search. */
@Injectable({ providedIn: 'root' })
export class Panels {
  readonly open = signal<'bag' | 'search' | null>(null);
}
