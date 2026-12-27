import { Injectable, signal } from '@angular/core';

/** What lies on top of the page: the bag, the search, or the categories on a phone. */
@Injectable({ providedIn: 'root' })
export class Panels {
  readonly open = signal<'bag' | 'search' | 'menu' | null>(null);
}
