import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BannersComponent } from '../parts/banners.component';
import { linkOf, percentOff, timeLeft } from './links';
import { HomeSection } from './models';

const card = (linkType?: string, linkTarget?: string) => ({ imageReferenceId: 'I', linkType, linkTarget }) as never;

describe('links of banners', () => {
  it('always stay in the shop', () => {
    expect(linkOf(card('CATEGORY', 'C1'))).toEqual({ path: ['/search'], params: { category: 'C1' } });
    expect(linkOf(card('PRODUCT', 'https://elsewhere.example'))).toEqual({ path: ['/product', 'https://elsewhere.example'], params: {} });
    expect(linkOf(card('DEALS'))).toEqual({ path: ['/search'], params: { deals: '1' } });
    expect([linkOf(card()), linkOf(card('CATEGORY')), linkOf(card('OTHER', 'x'))]).toEqual([null, null, null]);
  });

  it('count down to the second, and never promise too much', () => {
    const now = Date.parse('2026-12-01T10:00:00Z');
    expect(timeLeft('2026-12-03T14:12:09Z', now)).toBe('2 days 04:12:09');
    expect(timeLeft('2026-12-01T10:00:09Z', now)).toBe('00:00:09');
    expect(timeLeft('2026-12-01T10:00:00Z', now)).toBeNull();
    expect([percentOff(54, 72), percentOff(66.7, 100), percentOff(99.9, 100)]).toEqual([25, 33, 0]);
  });
});

describe('BannersComponent', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function open(content: HomeSection['content'], count = 3) {
    TestBed.configureTestingModule({ imports: [BannersComponent], providers: [provideRouter([])] });
    Element.prototype.scrollTo ??= () => undefined;
    const fixture = TestBed.createComponent(BannersComponent);
    fixture.componentRef.setInput('section', { referenceId: 'S', kindCode: 'BANNERS', title: null, subtitle: null, products: null, content: { ...content, cards: Array.from({ length: count }, () => card()) } });
    fixture.detectChanges();
    const wait = (ms: number) => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
      return fixture.componentInstance.at();
    };
    return { banners: fixture.componentInstance, wait, fixture };
  }

  it('turn at the speed that was set, go round, and rest while somebody looks', () => {
    const { banners, wait, fixture } = open({ autoplay: true, seconds: 2.5 });
    expect([wait(2400), wait(200), wait(2500), wait(2500)]).toEqual([0, 1, 2, 0]);
    banners.resting.set(true);
    fixture.detectChanges();
    expect(wait(20_000)).toBe(0);
  });

  it('stand still without autoplay, and stop where the last ones are in view', () => {
    const { banners, wait } = open({ perView: 2, seconds: 2 }, 4);
    expect(wait(20_000)).toBe(0);
    expect(banners.stops()).toBe(3);
    banners.go(-1);
    expect(banners.at()).toBe(2);
  });
});
