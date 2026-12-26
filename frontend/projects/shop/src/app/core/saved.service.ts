import { computed, effect, Injectable, signal } from '@angular/core';

const KEY = 'shop.saved';
/** As many as the server answers for in one go. */
const MOST = 100;

/** Things somebody likes, newest first, kept in this browser. */
@Injectable({ providedIn: 'root' })
export class SavedService {
  readonly ids = signal<string[]>(read());
  readonly count = computed(() => this.ids().length);

  constructor() {
    effect(() => localStorage.setItem(KEY, JSON.stringify(this.ids())));
    window.addEventListener('storage', (event) => {
      if (event.key === KEY) this.ids.set(read());
    });
  }

  has(id: string): boolean {
    return this.ids().includes(id);
  }

  add(id: string): void {
    this.ids.update((ids) => [id, ...ids.filter((known) => known !== id)].slice(0, MOST));
  }

  remove(id: string): void {
    this.ids.update((ids) => ids.filter((known) => known !== id));
  }

  toggle(id: string): void {
    if (this.has(id)) this.remove(id);
    else this.add(id);
  }
}

function read(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}
