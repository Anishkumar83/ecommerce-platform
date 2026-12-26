import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, contentChild, input, TemplateRef } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { PermissionResponse } from '../../core/models/identity.models';
import { PermissionService } from '../../core/services/permission.service';
import { LabelPipe } from '../../shared/pipes/label.pipe';

const PAGE_SIZE = 100; // the API's maximum

/** Every permission, across as many pages as it takes. */
export function loadAllPermissions(service: PermissionService): Observable<PermissionResponse[]> {
  return service.searchPermissions({ size: PAGE_SIZE }).pipe(
    switchMap((first) => {
      const items = first.data?.items ?? [];
      const morePages = Math.max(0, (first.data?.totalPages ?? 1) - 1);
      if (!morePages) return of(items);
      return forkJoin(
        Array.from({ length: morePages }, (_, i) => service.searchPermissions({ page: i + 1, size: PAGE_SIZE })),
      ).pipe(map((pages) => items.concat(...pages.map((p) => p.data?.items ?? []))));
    }),
  );
}

export function matchesPermission(p: PermissionResponse, query: string): boolean {
  const q = query.trim().toLowerCase();
  return [p.permissionCode, p.permissionName, p.resourceCode, p.description].some((v) => v?.toLowerCase().includes(q));
}

/** PARTY_USER_READ belongs to resource PARTY_USER, operation READ. */
export function groupCodes(codes: string[]): { resource: string; operations: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const code of new Set(codes)) {
    const cut = code.lastIndexOf('_');
    const resource = cut > 0 ? code.slice(0, cut) : code;
    groups.set(resource, [...(groups.get(resource) ?? []), code.slice(cut + 1)]);
  }
  return [...groups].map(([resource, operations]) => ({ resource, operations }));
}

/** Permissions under their resource. Project `<ng-template let-permission>` to draw each row. */
@Component({
  selector: 'app-permission-groups',
  standalone: true,
  imports: [NgTemplateOutlet, LabelPipe],
  template: `
    @for (group of groups(); track group.resource) {
      <section class="group">
        <div>
          <h3>{{ group.resource | label }}</h3>
          <p class="cell-sub">{{ group.summary }}</p>
        </div>
        <ul>
          @for (permission of group.items; track permission.permissionCode) {
            <li>
              <ng-container *ngTemplateOutlet="row(); context: { $implicit: permission }" />
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: [
    `
      .group { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: var(--space-2) var(--space-6); padding: var(--space-3) var(--space-5); }
      .group + .group { border-top: 1px solid var(--border-subtle); }
      .group > div { padding-top: var(--space-2); }
      ul { margin: 0; padding: 0; list-style: none; }
      li { padding: var(--space-2) 0; }
      @media (max-width: 720px) { .group { grid-template-columns: minmax(0, 1fr); } }
    `,
  ],
})
export class PermissionGroupsComponent {
  readonly permissions = input.required<PermissionResponse[]>();
  /** Codes already granted. When set, each group shows how many of its permissions are granted. */
  readonly granted = input<string[] | null>(null);
  readonly row = contentChild.required<TemplateRef<{ $implicit: PermissionResponse }>>(TemplateRef);

  readonly groups = computed(() => {
    const granted = this.granted();
    const byResource = new Map<string, PermissionResponse[]>();
    for (const p of this.permissions()) {
      byResource.set(p.resourceCode, [...(byResource.get(p.resourceCode) ?? []), p]);
    }
    return [...byResource].map(([resource, items]) => ({
      resource,
      items,
      summary: granted
        ? `${items.filter((p) => granted.includes(p.permissionCode)).length} of ${items.length} granted`
        : `${items.length} ${items.length === 1 ? 'permission' : 'permissions'}`,
    }));
  });
}
