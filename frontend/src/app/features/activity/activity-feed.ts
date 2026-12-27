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
  /** Sign-ins would bury everything else, so without this they only come when asked for by kind. */
  signIns?: boolean;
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
  filter: ActivityFilter;
  path: string;
  label: string;
  /** Read already, but not shown yet. */
  waiting: Activity[];
  last?: Activity;
  more: boolean;
  failed: boolean;
}

/** Reads the activities of all services as one list, newest first: everything that fits at least one of the filters. */
export class ActivityFeed {
  private readonly sources: Source[];
  private readonly taken = new Set<string>();

  constructor(private readonly http: HttpClient, filters: ActivityFilter[]) {
    this.sources = filters.flatMap((filter) =>
      SOURCES
        .filter((s) => !filter.kindCode || s.kinds.includes(filter.kindCode))
        // Accounts belong to people, so they never match an organization.
        .filter((s) => !filter.organizationReferenceId || !s.kinds.includes('ACCOUNT'))
        .map(({ path, label }) => ({ filter, path, label, waiting: [], more: true, failed: false })),
    );
  }

  /** Names of the parts that could not be read. The others are shown anyway. */
  get missing(): string[] {
    return [...new Set(this.sources.filter((s) => s.failed).map((s) => s.label))];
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
    const { before, signIns, ...filter } = source.filter;
    if (source.path === 'activity' && !signIns) filter.kindCode ??= 'ACCOUNT';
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
      // Whoever has run dry but could have more may have something newer than the others.
      if (!next || this.sources.some((s) => s.more && !s.waiting.length)) break;
      const activity = next.waiting.shift()!;
      const id = `${next.path} ${activity.key}`;
      if (this.taken.has(id)) continue; // It fits two of the filters.
      this.taken.add(id);
      taken.push(activity);
    }
    return taken;
  }
}

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly http = inject(HttpClient);

  open(filters: ActivityFilter[]): ActivityFeed {
    return new ActivityFeed(this.http, filters);
  }
}
