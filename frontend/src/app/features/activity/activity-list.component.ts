import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { Activity, ActivityFeed, ActivityFilter, ActivityKind, ActivityService } from './activity-feed';
import { actorName, byDay, describe, detailOf, kindIcon, KINDS } from './activity-words';

const PAGE = 40;

/** Activities by day, with buttons for their kinds. More controls can be put on top, and more buttons (`extra`) beside the kinds. */
@Component({
  selector: 'app-activity-list',
  standalone: true,
  imports: [DatePipe, NgTemplateOutlet, RouterModule, AvatarComponent, EmptyStateComponent, IconComponent, SkeletonComponent],
  template: `
    <section class="panel">
      <ng-content />
      <div class="kinds" role="group" aria-label="What">
        @for (k of kinds; track k.value) {
          <button type="button" [attr.aria-pressed]="kind() === k.value" (click)="kind.set(kind() === k.value ? undefined : k.value)"><app-icon [name]="k.icon" [size]="15" />{{ k.label }}</button>
        }
        <ng-content select="[extra]" />
      </div>

      @if (missing().length) {
        <div class="notice notice-warning gap" role="status">
          <span>{{ missing().join(', ') }} could not be loaded, so this list is not complete.</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="start()">Try again</button>
        </div>
      }

      @for (d of days(); track d.day) {
        <h2 class="day">{{ d.day | date: 'EEEE, d MMMM y' }}</h2>
        <ol class="feed">
          @for (g of d.groups; track g.first.kindCode + g.first.key) {
            <li>
              <ng-container [ngTemplateOutlet]="entry" [ngTemplateOutletContext]="{ $implicit: g.first }" />
              @if (g.rest.length) {
                <details>
                  <summary>and {{ g.rest.length }} more like this</summary>
                  @for (a of g.rest; track a.key) {
                    <ng-container [ngTemplateOutlet]="line" [ngTemplateOutletContext]="{ $implicit: a }" />
                  }
                </details>
              }
            </li>
          }
        </ol>
      } @empty {
        @if (!loading() && !missing().length) {
          <app-empty-state title="Nothing happened here" [description]="emptyText()" />
        }
      }
      @if (loading()) {
        <div class="panel-body"><app-skeleton [lines]="days().length ? 2 : 8" height="2.4rem" gap="16px" /></div>
      } @else if (more()) {
        <div class="panel-foot foot"><button type="button" class="btn btn-secondary" (click)="load()">Show older</button></div>
      }
    </section>

    <ng-template #entry let-a>
      <div class="entry">
        <span class="face"><app-avatar [name]="actor(a)" [size]="38" /><i><app-icon [name]="icon(a.kindCode)" [size]="12" /></i></span>
        <span class="what">
          <span>
            @if (personRoute(a); as route) { <a class="cell-main inline" [routerLink]="route">{{ actor(a) }}</a> } @else { <b class="cell-main inline">{{ actor(a) }}</b> }
            {{ words(a).verb }}
            @if (words(a).route; as route) { <a [routerLink]="route">{{ words(a).subject }}</a> } @else { {{ words(a).subject }} }
          </span>
          <span class="cell-sub">
            @if (a.organizationReferenceId && a.organizationName && a.organizationName !== words(a).subject) {
              <a routerLink="/admin/activity" [queryParams]="{ organization: a.organizationReferenceId, name: a.organizationName }">{{ a.organizationName }}</a>{{ detail(a) ? ', ' : '' }}
            }{{ detail(a) }}
          </span>
        </span>
        <time [attr.datetime]="a.at">{{ a.at | date: 'HH:mm' }}</time>
      </div>
    </ng-template>

    <ng-template #line let-a>
      <p class="line">
        <span>@if (words(a).route; as route) { <a [routerLink]="route">{{ words(a).subject }}</a> } @else { {{ words(a).verb }} }@if (detail(a)) { <span class="text-muted">, {{ detail(a) }}</span> }</span>
        <time [attr.datetime]="a.at">{{ a.at | date: 'HH:mm' }}</time>
      </p>
    </ng-template>
  `,
  styles: [`
    .kinds { display: flex; flex-wrap: wrap; gap: var(--space-2); padding: var(--space-4) var(--space-5); border-bottom: 1px solid var(--border-default); }
    .kinds button, .kinds ::ng-deep [extra] { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0 12px; border: 1px solid var(--border-default); border-radius: 999px; background: var(--bg-surface); color: var(--text-secondary); font: inherit; cursor: pointer; transition: border-color var(--transition-fast), background var(--transition-fast), color var(--transition-fast); }
    .kinds button:hover { border-color: var(--border-hover); color: var(--text-primary); }
    .kinds [aria-pressed='true'], .kinds ::ng-deep [extra] { border-color: var(--color-primary); background: var(--color-primary-light); color: var(--color-primary); font-weight: 600; }
    .gap { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; margin: var(--space-4) var(--space-5) 0; }
    .day { position: sticky; top: 56px; z-index: 1; margin: 0; padding: var(--space-3) var(--space-5); background: var(--bg-subtle); border-block: 1px solid var(--border-subtle); font-size: var(--font-size-sm); font-weight: 620; color: var(--text-secondary); }
    .feed { margin: 0; padding: 0; list-style: none; }
    li { position: relative; padding: var(--space-3) var(--space-5); animation: riseIn 260ms var(--ease-out) backwards; transition: background var(--transition-fast); }
    li:hover { background: var(--bg-surface-hover); }
    li + li::before { content: ''; position: absolute; left: calc(var(--space-5) + 18px); top: -10px; height: 20px; width: 2px; background: var(--border-default); }
    .entry { display: flex; align-items: center; gap: var(--space-4); }
    .face { position: relative; flex: none; } .face i { position: absolute; right: -5px; bottom: -4px; display: grid; place-items: center; width: 21px; height: 21px; border: 2px solid var(--bg-surface); border-radius: 50%; background: var(--color-primary); color: var(--on-primary); }
    .what { flex: 1; min-width: 0; line-height: 1.45; overflow-wrap: anywhere; } .inline { display: inline; } .what .cell-sub { display: block; } .what .cell-sub:empty { display: none; }
    time { flex: none; color: var(--text-muted); font-variant-numeric: tabular-nums; }
    details { margin: 4px 0 0 54px; } summary { width: fit-content; color: var(--color-primary); cursor: pointer; }
    .line { display: flex; justify-content: space-between; gap: var(--space-4); margin: 0; padding: 6px 0; border-bottom: 1px solid var(--border-subtle); }
    .foot { display: flex; justify-content: center; }
  `],
})
export class ActivityListComponent {
  private readonly service = inject(ActivityService);

  /** Shows what fits at least one of them. */
  readonly filters = input.required<ActivityFilter[]>();
  readonly emptyText = input('Try another day, or take a filter away.');

  readonly kinds = KINDS;
  readonly icon = kindIcon;
  readonly actor = actorName;
  readonly words = describe;
  readonly detail = detailOf;
  readonly kind = signal<ActivityKind | undefined>(undefined);

  private readonly activities = signal<Activity[]>([]);
  readonly days = computed(() => byDay(this.activities()));
  readonly loading = signal(false);
  readonly more = signal(false);
  readonly missing = signal<string[]>([]);
  private feed!: ActivityFeed;

  constructor() {
    effect(() => {
      this.filters();
      this.kind();
      untracked(() => this.start());
    });
  }

  start(): void {
    this.feed = this.service.open(this.filters().map((filter) => ({ ...filter, kindCode: this.kind() ?? filter.kindCode })));
    this.activities.set([]);
    this.missing.set([]);
    this.load();
  }

  load(): void {
    const feed = this.feed;
    this.loading.set(true);
    feed.next(PAGE).subscribe((next) => {
      if (feed !== this.feed) return; // The filters have changed since.
      this.activities.update((all) => [...all, ...next]);
      this.missing.set(feed.missing);
      this.more.set(feed.more);
      this.loading.set(false);
    });
  }

  personRoute(a: Activity): string[] | null {
    return a.actorUserReferenceId ? [a.byCode === 'CUSTOMER' ? '/order/customers' : '/admin/users', a.actorUserReferenceId] : null;
  }
}
