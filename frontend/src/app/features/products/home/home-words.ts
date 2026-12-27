import { HomeContent, HomeSection, LinkType, SectionKind } from '../../../core/models/product.models';

export const KINDS: { value: SectionKind; label: string; icon: string; explain: string; start: HomeContent; title?: string }[] = [
  { value: 'BANNERS', label: 'Banners', icon: 'image', explain: 'Large pictures that take turns, with words and a button.', start: { width: 'FULL', height: 560, perView: 1, autoplay: true, seconds: 6, effect: 'SLIDE', cards: [] } },
  { value: 'PRODUCTS', label: 'Products', icon: 'package', explain: 'Deals of the day, trending, newest, one category or occasion, or your own choice.', start: { source: 'NEWEST', count: 8, layout: 'RAIL' } },
  { value: 'TILES', label: 'Picture tiles', icon: 'grid', explain: 'Pictures side by side, such as Sports, Office, Ethnic and Festival.', start: { perView: 4, cards: [] } },
  { value: 'CATEGORIES', label: 'Categories', icon: 'layers', explain: 'The categories by name, with a picture of each.', start: {}, title: 'Explore the shop' },
  { value: 'STORIES', label: 'Lookbook', icon: 'panel', explain: 'The newest product of five categories, on a dark stage.', start: {} },
  { value: 'COLOURS', label: 'By colour', icon: 'sun', explain: 'Products sorted by the colour of their pictures.', start: {}, title: 'What colour are you in the mood for?' },
  { value: 'GLANCE', label: 'First glance', icon: 'heart', explain: 'A stack of cards to save or let go.', start: {} },
  { value: 'PROMISES', label: 'How buying works', icon: 'info', explain: 'Pay on delivery, 30 days to return, follow every step.', start: {} },
];
export const kindOf = (code: SectionKind) => KINDS.find((k) => k.value === code) ?? KINDS[0];

export const SOURCES: { value: NonNullable<HomeContent['source']>; label: string; explain: string }[] = [
  { value: 'DEALS', label: 'Deals', explain: 'Products with a deal right now, largest saving first. Customers see when the first one ends.' },
  { value: 'TRENDING', label: 'Trending', explain: 'What customers bought most in the last 30 days.' },
  { value: 'NEWEST', label: 'Newest', explain: 'What was added last.' },
  { value: 'CATEGORY', label: 'One category', explain: 'The newest of a category.' },
  { value: 'OPTION', label: 'One occasion', explain: 'Products with a detail, such as Festival or Linen.' },
  { value: 'PICKED', label: 'My own choice', explain: 'Exactly these products, in this order.' },
];
export const LINKS: { value: LinkType; label: string }[] = [
  { value: 'CATEGORY', label: 'A category' }, { value: 'OPTION', label: 'An occasion or detail' }, { value: 'PRODUCT', label: 'A product' }, { value: 'SEARCH', label: 'A search' }, { value: 'DEALS', label: 'All deals' },
];

/** Whether customers see it right now, and otherwise why not. */
export function stateOf(section: Pick<HomeSection, 'activeCode' | 'startsAt' | 'endsAt'>, now = Date.now()): { shown: boolean; label: string; badge: string } {
  if (section.activeCode !== 'ACTV') return { shown: false, label: 'Off', badge: 'INACTIVE' };
  if (section.endsAt && Date.parse(section.endsAt) <= now) return { shown: false, label: 'Over', badge: 'EXPIRED' };
  if (section.startsAt && Date.parse(section.startsAt) > now) return { shown: false, label: 'Planned', badge: 'PENDING' };
  return { shown: true, label: 'Shown', badge: 'ACTIVE' };
}

/** What a section holds, in a few words. */
export function summaryOf({ kindCode, content: c }: Pick<HomeSection, 'kindCode' | 'content'>): string {
  const cards = c.cards?.length ?? 0;
  switch (kindCode) {
    case 'BANNERS': return `${cards} ${cards === 1 ? 'banner' : 'banners'}, ${c.height ?? 480} pixels high${c.autoplay && cards > (c.perView ?? 1) ? `, a new one every ${c.seconds ?? 6} seconds` : ''}`;
    case 'TILES': return `${cards} ${cards === 1 ? 'tile' : 'tiles'}, ${c.perView ?? 4} in a row`;
    case 'PRODUCTS': {
      const source = SOURCES.find((s) => s.value === c.source)?.label ?? 'Products';
      return c.source === 'PICKED' ? `${source}: ${c.productReferenceIds?.length ?? 0} products` : `${source}, up to ${c.count ?? 8}`;
    }
    case 'CATEGORIES': return c.categoryReferenceIds?.length ? `${c.categoryReferenceIds.length} categories` : 'All categories';
    default: return kindOf(kindCode).explain;
  }
}

/** For <input type="datetime-local">, in the time zone of the person who looks at it. */
export function toField(time?: string | null): string {
  if (!time) return '';
  const date = new Date(time);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
export const fromField = (value: string): string | null => (value ? new Date(value).toISOString() : null);

export const move = <T>(list: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
