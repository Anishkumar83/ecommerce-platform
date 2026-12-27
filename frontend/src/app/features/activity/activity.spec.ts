import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Activity, ActivityFeed, ActivityFilter } from './activity-feed';
import { byDay, describe as inWords, detailOf } from './activity-words';

const act = (key: string, at: string, more: Partial<Activity> = {}): Activity => ({
  key, at, kindCode: 'ORDER', eventCode: 'PLACED', byCode: 'CUSTOMER', actor: 'ann', actorName: 'Ann Lee', actorUserReferenceId: 'U1', organizationReferenceId: 'S1',
  organizationName: 'Shop', subjectReferenceId: 'O1', subjectName: 'Lamp', detail: null, ...more,
});
const at = (minute: number) => `2026-12-01T10:${String(minute).padStart(2, '0')}:00Z`;

describe('ActivityFeed', () => {
  let http: HttpTestingController;
  function open(...filters: ActivityFilter[]) {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    return new ActivityFeed(TestBed.inject(HttpClient), filters);
  }
  const answer = (path: string, items: Activity[], more = false) => {
    const request = http.expectOne(`/api/v1/${path}/search`);
    request.flush({ data: { items, more } });
    return request.request.body;
  };

  it('puts the services together in order, and never skips older ones of a busy service', () => {
    const feed = open({});
    const seen: string[] = [];
    feed.next(2).subscribe((next) => seen.push(...next.map((a) => a.key)));
    answer('order/activity', [act('o9', at(9)), act('o8', at(8))], true);
    answer('product/activity', [act('p5', at(5))]);
    answer('party/activity', []);
    answer('workflow/activity', []);
    expect(answer('activity', [act('a7', at(7)), act('a1', at(1))]).kindCode).toBe('ACCOUNT');
    expect(seen).toEqual(['o9', 'o8']);

    feed.next(2).subscribe((next) => seen.push(...next.map((a) => a.key)));
    // The orders go on after the last one read. The accounts still wait here, and need no request.
    expect(answer('order/activity', [act('o6', at(6))])).toMatchObject({ before: at(8), beforeKey: 'o8' });
    http.expectNone('/api/v1/activity/search');
    expect(seen).toEqual(['o9', 'o8', 'a7', 'o6']);
    feed.next(5).subscribe((next) => seen.push(...next.map((a) => a.key)));
    expect(seen.slice(4)).toEqual(['p5', 'a1']);
    expect(feed.more).toBe(false);
  });

  it('shows an entry that fits two filters once', () => {
    const feed = open({ organizationReferenceId: 'P1', kindCode: 'ORGANIZATION' }, { actor: 'ann', kindCode: 'ORGANIZATION' });
    let seen: string[] = [];
    feed.next(5).subscribe((next) => (seen = next.map((a) => a.key)));
    const [mine, byMe] = http.match('/api/v1/party/activity/search');
    mine.flush({ data: { items: [act('3', at(3)), act('1', at(1))], more: false } });
    byMe.flush({ data: { items: [act('3', at(3)), act('2', at(2))], more: false } });
    expect(seen).toEqual(['3', '2', '1']);
  });

  it('shows the rest when one service is down, and says what is missing', () => {
    const feed = open({ organizationReferenceId: 'S1' });
    let seen: Activity[] = [];
    feed.next(2).subscribe((next) => (seen = next));
    http.expectOne('/api/v1/order/activity/search').flush(null, { status: 502, statusText: 'Bad gateway' });
    answer('product/activity', [act('p5', at(5))]);
    answer('party/activity', []);
    answer('workflow/activity', []);
    http.expectNone('/api/v1/activity/search');
    expect([seen.length, feed.missing]).toEqual([1, ['Orders and returns']]);
  });
});

describe('activity words', () => {
  it('counts the same thing done several times in a row as one entry', () => {
    const groups = byDay([act('3', at(3)), act('2', at(2)), act('1', at(1), { actor: 'bob' }), act('0', '2026-11-20T10:00:00Z', { actor: 'bob' })]);
    expect(groups.map((d) => d.groups.map((g) => g.rest.length))).toEqual([[1, 0], [0]]);
  });

  it('tells what people do to their own account from what is done to it', () => {
    const own = act('1', at(1), { kindCode: 'ACCOUNT', eventCode: 'CREATE_USER', actor: 'ann', subjectName: 'ann' });
    expect(inWords(own)).toEqual({ verb: 'created an account', subject: '', route: null });
    expect(inWords({ ...own, actor: 'admin' })).toMatchObject({ verb: 'created the account', subject: 'ann' });
  });

  it('never fails on an event it does not know', () => {
    expect(inWords(act('1', at(1), { eventCode: 'SOMETHING_NEW' })).verb).toBe('something new');
    expect(detailOf(act('1', at(1), { kindCode: 'ONBOARDING', detail: 'COMPLIANCE_REVIEW' }))).toBe('Next: compliance review');
  });
});
