import { Component, computed, inject, input } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

/** Keyed by the route path the page is served at. */
export type UnavailablePages = Record<string, { title: string; description: string }>;

/** A planned page that is not built yet: what it will do, and the way back. */
@Component({
  selector: 'app-unavailable-page',
  standalone: true,
  imports: [RouterModule, PageHeaderComponent, EmptyStateComponent],
  template: `
    <div class="page">
      <app-page-header [title]="page().title" />
      <div class="panel">
        <app-empty-state title="Not available yet" [description]="page().description">
          <a class="btn btn-secondary" [routerLink]="homeUrl()">Back to {{ homeLabel() }}</a>
        </app-empty-state>
      </div>
    </div>
  `,
})
export class UnavailablePageComponent {
  private readonly path = inject(ActivatedRoute).snapshot.routeConfig?.path ?? '';

  readonly pages = input.required<UnavailablePages>();
  readonly homeUrl = input.required<string>();
  readonly homeLabel = input.required<string>();

  readonly page = computed(() => this.pages()[this.path]);
}
