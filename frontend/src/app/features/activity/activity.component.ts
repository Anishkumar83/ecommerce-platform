import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { ActivityBy } from './activity-feed';
import { ActivityListComponent } from './activity-list.component';

/** What customers and organizations did, across the whole platform. */
@Component({
  selector: 'app-activity',
  standalone: true,
  imports: [ActivityListComponent, IconComponent, PageHeaderComponent, SearchBarComponent],
  template: `
    <div class="page">
      <app-page-header title="Activity" subtitle="What customers and organizations did, newest first. Sign-ins have their own button.">
        <button type="button" class="btn btn-secondary" [disabled]="list.loading()" (click)="list.start()"><app-icon name="refresh" />Refresh</button>
      </app-page-header>
      <app-activity-list #list [filters]="filters()">
        <div class="tools">
          <div class="segmented" role="group" aria-label="Who">
            @for (w of who; track w.value) {
              <button type="button" [attr.aria-pressed]="by() === w.value" (click)="by.set(w.value)">{{ w.label }}</button>
            }
          </div>
          <app-search-bar placeholder="Person, organization or product" [value]="query()" (searchChange)="query.set($event)" />
          <label class="until">Up to <input type="date" class="form-control" [value]="until()" (change)="until.set($any($event.target).value)" /></label>
        </div>
        @if (only(); as o) {
          <button extra type="button" [attr.aria-label]="'Show everybody again, not only ' + o.name" (click)="everybody()">Only {{ o.name }}<app-icon name="x" [size]="14" /></button>
        }
      </app-activity-list>
    </div>
  `,
  styles: [`
    .tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3) var(--space-4); padding: var(--space-4) var(--space-5) 0; }
    .tools .segmented { max-width: 100%; overflow-x: auto; } .tools .segmented button { flex: none; white-space: nowrap; }
    .tools app-search-bar { flex: 1 1 240px; }
    .until { display: flex; align-items: center; gap: var(--space-2); color: var(--text-secondary); white-space: nowrap; } .until input { width: auto; }
  `],
})
export class ActivityComponent {
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });

  readonly who: { value: ActivityBy | undefined; label: string }[] = [
    { value: undefined, label: 'Everybody' }, { value: 'CUSTOMER', label: 'Customers' }, { value: 'ORGANIZATION', label: 'Organizations' }, { value: 'STAFF', label: 'Our staff' },
  ];
  readonly by = signal<ActivityBy | undefined>(undefined);
  readonly query = signal('');
  /** The last day to show, as the date field has it. */
  readonly until = signal('');
  /** One person or organization, from a link on their page. */
  readonly only = computed(() => {
    const [organization, actor] = [this.params().get('organization') ?? undefined, this.params().get('actor') ?? undefined];
    return organization || actor ? { organization, actor, name: this.params().get('name') || organization || actor } : null;
  });
  readonly filters = computed(() => {
    const before = this.until() ? new Date(`${this.until()}T00:00`) : undefined;
    before?.setDate(before.getDate() + 1);
    return [{
      byCode: this.by(), query: this.query().trim() || undefined, before: before?.toISOString(),
      actor: this.only()?.actor, organizationReferenceId: this.only()?.organization,
    }];
  });

  everybody(): void {
    this.router.navigate([], { queryParams: {} });
  }
}
