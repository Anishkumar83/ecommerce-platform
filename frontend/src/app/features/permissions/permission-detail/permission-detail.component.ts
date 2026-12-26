import { formatDate } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermissionResponse, RoleResponse } from '../../../core/models/identity.models';
import { PermissionService } from '../../../core/services/permission.service';
import { RoleService } from '../../../core/services/role.service';
import { InfoCardComponent, InfoItem } from '../../../shared/cards/info-card/info-card.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';

@Component({
  selector: 'app-permission-detail',
  standalone: true,
  imports: [
    RouterModule,
    PageHeaderComponent,
    InfoCardComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    SkeletonComponent,
  ],
  template: `
    <div class="page">
      <app-page-header
        [title]="permission()?.permissionName || id()"
        [subtitle]="permission()?.description"
        [breadcrumbs]="[
          { label: 'Permissions', url: '/admin/permissions' },
          { label: permission()?.permissionName || id() },
        ]"
      >
        @if (permission(); as p) {
          <app-status-badge meta [status]="p.statusCode" />
        }
      </app-page-header>

      @if (loadError()) {
        <div class="panel">
          <app-empty-state title="This permission could not be loaded" [description]="loadError()">
            <button type="button" class="btn btn-secondary" (click)="load()">Try again</button>
          </app-empty-state>
        </div>
      } @else if (!permission()) {
        <div class="panel panel-body"><app-skeleton [lines]="4" gap="16px" /></div>
      } @else {
        <app-info-card title="Details" [items]="facts()" />

        <section class="panel">
          <div class="panel-head"><h2 class="h3">Roles that allow this</h2></div>
          @if (rolesError()) {
            <app-empty-state title="Roles could not be loaded" [description]="rolesError()">
              <button type="button" class="btn btn-secondary" (click)="loadRoles()">Try again</button>
            </app-empty-state>
          } @else if (!roles()) {
            <div class="panel-body"><app-skeleton [lines]="3" gap="16px" /></div>
          } @else {
            <div class="row-list">
              @for (role of roles(); track role.roleCode) {
                <a [routerLink]="['/admin/roles', role.roleCode]">
                  <span>
                    <span class="cell-main">{{ role.roleName }}</span>
                    <span class="cell-sub">{{ role.description }}</span>
                  </span>
                </a>
              } @empty {
                <p class="text-muted">No role allows this yet. Open a role to grant it.</p>
              }
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class PermissionDetailComponent implements OnInit {
  private readonly permissionService = inject(PermissionService);
  private readonly roleService = inject(RoleService);

  readonly id = input.required<string>(); // permissionCode

  readonly permission = signal<PermissionResponse | null>(null);
  readonly loadError = signal<string>('');
  readonly roles = signal<RoleResponse[] | null>(null);
  readonly rolesError = signal<string>('');

  readonly facts = computed<InfoItem[]>(() => {
    const p = this.permission();
    if (!p) return [];
    const label = new LabelPipe();
    return [
      { label: 'Code', value: p.permissionCode, isCode: true, copyable: true },
      { label: 'Resource', value: label.transform(p.resourceCode) },
      { label: 'Action', value: label.transform(p.operationCode) },
      { label: 'Created', value: formatDate(p.createdAt, 'd MMM y, HH:mm', 'en-US') },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loadError.set('');
    this.permissionService.getPermissionDetail({ permissionCode: this.id() }).subscribe({
      next: (res) => this.permission.set(res.data),
      error: (err) => this.loadError.set(err?.error?.message || 'The server did not respond.'),
    });
    this.loadRoles();
  }

  loadRoles(): void {
    this.rolesError.set('');
    this.roleService.searchRoles({ size: 100 }).subscribe({
      next: (res) => this.roles.set((res.data?.items ?? []).filter((r) => r.permissions?.includes(this.id()))),
      error: (err) => this.rolesError.set(err?.error?.message || 'The server did not respond.'),
    });
  }
}
