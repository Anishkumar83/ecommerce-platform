import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Product } from '../core/models';
import { SavedService } from '../core/saved.service';
import { DeckComponent } from './deck.component';

const product = (referenceId: string) => ({ referenceId, name: referenceId, price: 1, currencyCode: 'USD', imageReferences: [] }) as unknown as Product;

describe('DeckComponent', () => {
  function open() {
    localStorage.clear();
    vi.useFakeTimers();
    TestBed.configureTestingModule({ imports: [DeckComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(DeckComponent);
    fixture.componentRef.setInput('products', [product('A'), product('B')]);
    fixture.detectChanges();
    return { deck: fixture.componentInstance, saved: TestBed.inject(SavedService) };
  }
  afterEach(() => vi.useRealTimers());

  it('saves what goes to the right and forgets what goes to the left', () => {
    const { deck, saved } = open();
    deck.decide(true);
    deck.decide(true); // A second press while the card is leaving must not take the next one too.
    vi.advanceTimersByTime(800);
    expect(deck.left().map((p) => p.referenceId)).toEqual(['B']);
    deck.decide(false);
    vi.advanceTimersByTime(800);
    expect(deck.left()).toEqual([]);
    expect(saved.ids()).toEqual(['A']);
  });

  it('puts a card back that was only nudged', () => {
    const { deck, saved } = open();
    deck.hold({ clientX: 100, button: 0, currentTarget: {} } as unknown as PointerEvent);
    deck.drag({ clientX: 150 } as PointerEvent);
    deck.drop();
    vi.advanceTimersByTime(800);
    expect(deck.x()).toBe(0);
    expect(deck.left().length).toBe(2);
    expect(saved.count()).toBe(0);
  });
});
