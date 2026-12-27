import { fromField, move, stateOf, summaryOf, toField } from './home-words';

describe('front page', () => {
  const now = Date.parse('2026-12-01T10:00:00Z');
  const section = (activeCode: string, startsAt: string | null = null, endsAt: string | null = null) => ({ activeCode, startsAt, endsAt });

  it('says whether customers see a section, and why not', () => {
    expect(stateOf(section('ACTV'), now).label).toBe('Shown');
    expect(stateOf(section('INACTV'), now).label).toBe('Off');
    expect(stateOf(section('ACTV', '2026-12-01T10:00:01Z'), now).label).toBe('Planned');
    expect(stateOf(section('ACTV', null, '2026-12-01T10:00:00Z'), now).label).toBe('Over');
  });

  it('keeps the minute when a time goes through the date field', () => {
    const time = '2026-12-01T10:05:00.000Z';
    expect(fromField(toField(time))).toBe(time);
    expect([toField(null), fromField('')]).toEqual(['', null]);
  });

  it('moves one entry and leaves the rest in order', () => {
    expect(move(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(move(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
  });

  it('mentions the speed only when banners really take turns', () => {
    const cards = [{ imageReferenceId: '1' }, { imageReferenceId: '2' }];
    expect(summaryOf({ kindCode: 'BANNERS', content: { cards, autoplay: true, seconds: 4, height: 500 } })).toBe('2 banners, 500 pixels high, a new one every 4 seconds');
    expect(summaryOf({ kindCode: 'BANNERS', content: { cards, autoplay: true, perView: 2, height: 500 } })).toBe('2 banners, 500 pixels high');
  });
});
