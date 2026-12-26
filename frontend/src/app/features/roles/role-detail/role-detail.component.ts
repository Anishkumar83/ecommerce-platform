import { formatDate } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { PermissionResponse, RoleResponse } from '../../../core/models/identity.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PermissionService } from '../../../core/services/permission.service';
import { RoleService } from '../../../core/services/role.service';
import { InfoCardComponent, InfoItem } from '../../../shared/cards/info-card/info-card.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import {
  loadAllPermissions,
  matchesPermission,
  PermissionGroupsComponent,
} from '../../permissions/permission-groups.component';

@Component({
  selector: 'app-role-detail',
  standalone: true,
  imports: [
    PageHeaderComponent,
    InfoCardComponent,
    SearchBarComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    SkeletonComponent,
    PermissionGroupsComponent,
  ],
  template: `
    <div class="page">
      <app-page-header
        [title]="role()?.roleName || id()"
        [subtitle]="role()?.description"
        [breadcrumbs]="[{ label: 'Roles', url: '/admin/roles' }, { label: role()?.roleName || id() }]"
      >
        @if (role(); as r) {
          <app-status-badge meta [status]="r.statusCode" />
        }
      </app-page-header>

      @if (loadError()) {
        <div class="panel">
          <app-empty-state title="This role could not be loaded" [description]="loadError()">
            <button type="button" class="btn btn-secondary" (click)="load()">Try again</button>
          </app-empty-state>
        </div>
      } @else if (!role()) {
        <div class="panel panel-body"><app-skeleton [lines]="4" gap="16px" /></div>
      } @else {
        <app-info-card title="Details" [items]="facts()" />

        <section class="panel">
          <div class="panel-head">
            <div class="intro">
              <h2 class="h3">Permissions</h2>
              <p class="cell-sub">Ticking or unticking a permission saves straight away.</p>
            </div>
            <div class="tools">
              <app-search-bar
                placeholder="Permission name or code"
                [value]="permSearchText()"
                (searchChange)="permSearchText.set($event)"
              />
              <div class="segmented" role="group" aria-label="Permissions to show">
                <button type="button" [attr.aria-pressed]="!grantedOnly()" (click)="grantedOnly.set(false)">All</button>
                <button type="button" [attr.aria-pressed]="grantedOnly()" (click)="grantedOnly.set(true)">
                  Granted
                </button>
              </div>
            </div>
          </div>

          @if (permissionsError()) {
            <app-empty-state title="Permissions could not be loaded" [description]="permissionsError()">
              <button type="button" class="btn btn-secondary" (click)="loadPermissions()">Try again</button>
            </app-empty-state>
          } @else if (loadingPermissions()) {
            <div class="panel-body"><app-skeleton [lines]="8" height="1.5rem" gap="16px" /></div>
          } @else if (!filteredPermissions().length) {
            <app-empty-state
              title="No permissions to show"
              [description]="
                permSearchText() ? 'Try a different name or clear the search.' : 'This role does not allow anything yet.'
              "
            />
          } @else {
            <app-permission-groups [permissions]="filteredPermissions()" [granted]="isFiltered() ? null : assignedPermissions()">
              <ng-template let-permission>
                <label class="flex items-start gap-3">
                  <input
                    type="checkbox"
                    [checked]="isPermissionAssigned(permission.permissionCode)"
                    [disabled]="updatingPerm() !== null"
                    (change)="togglePermission(permission, $any($event.target))"
                  />
                  <span class="flex flex-1 flex-wrap items-start justify-between gap-1">
                    <span>
                      <span class="cell-main">{{ permission.permissionName }}</span>
                      <span class="cell-sub">{{ permission.description }}</span>
                    </span>
                    <span class="ref">{{ permission.permissionCode }}</span>
                  </span>
                </label>
              </ng-template>
            </app-permission-groups>
          }
        </section>
      }
    </div>
  `,
  styles: [
    `
      .intro { padding: var(--space-2) 0; }
      .tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
      .tools app-search-bar { width: 280px; max-width: 100%; }
      label { cursor: pointer; }
      input { margin-top: 2px; }
    `,
  ],
})
export class RoleDetailComponent implements OnInit {
  private readonly roleService = inject(RoleService);
  private readonly permissionService = inject(PermissionService);
  private readonly notificationService = inject(NotificationService);

  readonly id = input.required<string>(); // roleCode from route

  readonly role = signal<RoleResponse | null>(null);
  readonly loadError = signal<string>('');
  readonly allPermissions = signal<PermissionResponse[]>([]);
  readonly loadingPermissions = signal<boolean>(true);
  readonly permissionsError = signal<string>('');
  readonly assignedPermissions = signal<string[]>([]);
  readonly permSearchText = signal<string>('');
  readonly grantedOnly = signal<boolean>(false);
  readonly updatingPerm = signal<string | null>(null);

  readonly facts = computed<InfoItem[]>(() => {
    const r = this.role();
    if (!r) return [];
    return [
      { label: 'Code', value: r.roleCode, isCode: true, copyable: true },
      { label: 'Permissions granted', value: String(this.assignedPermissions().length) },
      { label: 'Created', value: formatDate(r.createdAt, 'd MMM y, HH:mm', 'en-US') },
    ];
  });

  /** "2 of 3 granted" would be wrong while some of the three are hidden. */
  readonly isFiltered = computed(() => this.grantedOnly() || !!this.permSearchText());

  readonly filteredPermissions = computed(() =>
    this.allPermissions().filter(
      (p) =>
        (!this.grantedOnly() || this.isPermissionAssigned(p.permissionCode)) &&
        matchesPermission(p, this.permSearchText()),
    ),
  );

  ngOnInit(): void {
    this.load();
    this.loadPermissions();
  }

  load(): void {
    this.loadError.set('');
    this.roleService.getRoleDetail({ roleCode: this.id() }).subscribe({
      next: (res) => {
        this.assignedPermissions.set(res.data?.permissions ?? []);
        this.role.set(res.data);
      },
      error: (err) => this.loadError.set(err?.error?.message || 'The server did not respond.'),
    });
  }

  loadPermissions(): void {
    this.loadingPermissions.set(true);
    this.permissionsError.set('');
    loadAllPermissions(this.permissionService).subscribe({
      next: (items) => {
        this.allPermissions.set(items);
        this.loadingPermissions.set(false);
      },
      error: (err) => {
        this.permissionsError.set(err?.error?.message || 'The server did not respond.');
        this.loadingPermissions.set(false);
      },
    });
  }

  isPermissionAssigned(permCode: string): boolean {
    return this.assignedPermissions().includes(permCode);
  }

  togglePermission(permission: PermissionResponse, checkbox: HTMLInputElement): void {
    const { permissionCode, permissionName } = permission;
    const wasGranted = this.isPermissionAssigned(permissionCode);
    const request = { roleCode: this.id(), permissionCode };
    this.updatingPerm.set(permissionCode);

    (wasGranted ? this.roleService.revokePermission(request) : this.roleService.assignPermission(request)).subscribe({
      next: () => {
        this.assignedPermissions.update((list) =>
          wasGranted ? list.filter((p) => p !== permissionCode) : [...list, permissionCode],
        );
        this.updatingPerm.set(null);
        this.notificationService.success(permissionName, wasGranted ? 'Permission removed' : 'Permission granted');
      },
      error: (err) => {
        checkbox.checked = wasGranted; // the binding never changed, so put the box back by hand
        this.updatingPerm.set(null);
        this.notificationService.error(err?.error?.message || 'The permission could not be changed');
      },
    });
  }
}
