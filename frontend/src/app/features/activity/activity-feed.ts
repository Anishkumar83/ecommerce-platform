import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import { ApiResponse } from '../../core/models/api-response.model';

export type ActivityKind = 'ORDER' | 'RETURN' | 'PRODUCT' | 'ORGANIZATION' | 'ONBOARDING' | 'ACCOUNT' | 'SIGN_IN';
export type ActivityBy = 'CUSTOMER' | 'ORGANIZATION' | 'STAFF' | 'OTHER';

export interface Activity {
  key: string;
  at: string;
  kindCode: ActivityKind;
  eventCode: string;
  byCode: ActivityBy;
  /** A login, or the name of a service. */
  actor: string;
  actorName: string | null;
  actorUserReferenceId: string | null;
  organizationReferenceId: string | null;
  organizationName: string | null;
  subjectReferenceId: string;
  subjectName: string | null;
  detail: string | null;
}

export interface ActivityFilter {
  byCode?: ActivityBy;
  kindCode?: ActivityKind;
  query?: string;
  actor?: string;
  organizationReferenceId?: string;
  /** Only what happened before this time. */
  before?: string;
}

/** Each service tells about its own part. */
const SOURCES: { path: string; label: string; kinds: ActivityKind[] }[] = [
  { path: 'order/activity', label: 'Orders and returns', kinds: ['ORDER', 'RETURN'] },
  { path: 'product/activity', label: 'Products', kinds: ['PRODUCT'] },
  { path: 'party/activity', label: 'Organizations', kinds: ['ORGANIZATION'] },
  { path: 'workflow/activity', label: 'Onboarding', kinds: ['ONBOARDING'] },
  { path: 'activity', label: 'Accounts', kinds: ['ACCOUNT', 'SIGN_IN'] },
];

interface Source {
  path: string;
  label: string;
  /** Read already, but not shown yet. */
  waiting: Activity[];
  last?: Activity;
  more: boolean;
  failed: boolean;
}

/** Reads the activities of all services as one list, newest first. */
export class ActivityFeed {
  private readonly sources: Source[];

  constructor(private readonly http: HttpClient, private readonly filter: ActivityFilter) {
    this.sources = SOURCES
      .filter((s) => !filter.kindCode || s.kinds.includes(filter.kindCode))
      // Accounts belong to people, so they never match an organization.
      .filter((s) => !filter.organizationReferenceId || !s.kinds.includes('ACCOUNT'))
      .map(({ path, label }) => ({ path, label, waiting: [], more: true, failed: false }));
  }

  /** Names of the parts that could not be read. The others are shown anyway. */
  get missing(): string[] {
    return this.sources.filter((s) => s.failed).map((s) => s.label);
  }

  get more(): boolean {
    return this.sources.some((s) => s.more || s.waiting.length);
  }

  /** The next activities. A source is asked until it holds that many, so none of its older ones can be missed. */
  next(size: number): Observable<Activity[]> {
    const short = this.sources.filter((s) => s.more && s.waiting.length < size);
    return (short.length ? forkJoin(short.map((s) => this.fill(s, size))) : of([])).pipe(map(() => this.take(size)));
  }

  private fill(source: Source, size: number): Observable<unknown> {
    const { before, ...filter } = this.filter;
    // Sign-ins would bury everything else, so they only come when asked for.
    if (source.path === 'activity') filter.kindCode ??= 'ACCOUNT';
    const from = source.last ? { before: source.last.at, beforeKey: source.last.key } : { before };
    return this.http.post<ApiResponse<{ items: Activity[]; more: boolean }>>(`/api/v1/${source.path}/search`, { ...filter, ...from, size }).pipe(
      map(({ data }) => {
        source.waiting.push(...data.items);
        source.last = data.items.at(-1) ?? source.last;
        source.more = data.more;
      }),
      catchError(() => {
        source.failed = true;
        source.more = false;
        return of(null);
      }),
    );
  }

  private take(size: number): Activity[] {
    const taken: Activity[] = [];
    while (taken.length < size) {
      const next = this.sources.filter((s) => s.waiting.length).sort((a, b) => Date.parse(b.waiting[0].at) - Date.parse(a.waiting[0].at))[0];
      if (!next) break;
      taken.push(next.waiting.shift()!);
    }
    return taken;
  }
}

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly http = inject(HttpClient);

  open(filter: ActivityFilter): ActivityFeed {
    return new ActivityFeed(this.http, filter);
  }
}
