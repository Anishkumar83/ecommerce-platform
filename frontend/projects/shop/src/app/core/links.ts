import { BannerCard } from './models';

export interface Link { path: string[]; params: Record<string, string> }

/** Where a banner leads. Always within the shop. */
export function linkOf(card: BannerCard): Link | null {
  const target = card.linkTarget?.trim() ?? '';
  if (card.linkType === 'DEALS') return { path: ['/search'], params: { deals: '1' } };
  if (!target) return null;
  switch (card.linkType) {
    case 'CATEGORY': return { path: ['/search'], params: { category: target } };
    case 'OPTION': return { path: ['/search'], params: { options: target } };
    case 'SEARCH': return { path: ['/search'], params: { q: target } };
    case 'PRODUCT': return { path: ['/product', target], params: {} };
    default: return null;
  }
}

/** Time left in words that change: "2 days 04:12:09". Null once it is over. */
export function timeLeft(end: string, now: number): string | null {
  const seconds = Math.floor((Date.parse(end) - now) / 1000);
  if (!(seconds > 0)) return null;
  const days = Math.floor(seconds / 86_400);
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
  return days ? `${days} ${days === 1 ? 'day' : 'days'} ${clock}` : clock;
}

/** Whole percent off, rounded down so it never promises more than it is. */
export const percentOff = (price: number, ordinary: number) => Math.floor((1 - price / ordinary) * 100 + 1e-9);
