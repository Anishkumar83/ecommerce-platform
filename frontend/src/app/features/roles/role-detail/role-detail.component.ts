import { Component, inject, OnInit, signal, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RoleService } from '../../../core/services/role.service';
import { PermissionService } from '../../../core/services/permission.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RoleResponse, PermissionResponse } from '../../../core/models/identity.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { InfoCardComponent, InfoItem } from '../../../shared/cards/info-card/info-card.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';

@Component({
  selector: 'app-role-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    InfoCardComponent,
    SearchBarComponent
  ],
  template: `
    <div class="role-detail-page animate-fade-in">
      <app-page-header
        [title]="role()?.roleName || id()"
        [subtitle]="'Role Code: ' + id()"
        [breadcrumbs]="[
          { label: 'Dashboard', url: '/dashboard' },
          { label: 'Roles', url: '/roles' },
          { label: id() }
        ]"
      >
        <a routerLink="/roles" class="btn btn-secondary">← Back to Roles</a>
      </app-page-header>

      <!-- Overview InfoCard -->
      <app-info-card
        title="Role Specifications"
        [items]="overviewItems()"
      ></app-info-card>

      <!-- Permissions Management Section -->
      <div class="surface-card permissions-card">
        <div class="perm-header">
          <div>
            <h3 class="perm-title">Role Permissions Management</h3>
            <p class="perm-subtitle">
              Grant or revoke fine-grained system access controls for users assigned this role.
            </p>
          </div>

          <app-search-bar
            placeholder="Search permissions..."
            [value]="permSearchText()"
            (searchChange)="permSearchText.set($event)"
          ></app-search-bar>
        </div>

        <div class="permissions-list">
          @for (perm of filteredPermissions(); track perm.permissionCode) {
            <div class="perm-row" [class.assigned]="isPermissionAssigned(perm.permissionCode)">
              <label class="perm-checkbox-label">
                <input
                  type="checkbox"
                  [checked]="isPermissionAssigned(perm.permissionCode)"
                  [disabled]="updatingPerm() === perm.permissionCode"
                  (change)="togglePermission(perm.permissionCode)"
                />
                <div class="perm-meta">
                  <div class="perm-title-row">
                    <span class="perm-name">{{ perm.permissionName }}</span>
                    <code class="font-mono perm-code">{{ perm.permissionCode }}</code>
                    <span class="badge" style="background-color: var(--bg-inset); color: var(--text-secondary);">
                      {{ perm.resourceCode }} : {{ perm.operationCode }}
                    </span>
                  </div>
                  <p class="perm-desc">{{ perm.description || 'No description provided' }}</p>
                </div>
              </label>

              @if (updatingPerm() === perm.permissionCode) {
                <span class="spinner spinner-primary"></span>
              }
            </div>
          }
          @if (filteredPermissions().length === 0) {
            <div class="perm-empty">No permissions match your search query.</div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .role-detail-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .permissions-card {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .perm-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: var(--space-4);
      flex-wrap: wrap;
    }

    .perm-title {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .perm-subtitle {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 2px 0 0 0;
    }

    .permissions-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      max-height: 480px;
      overflow-y: auto;
    }

    .perm-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-3) var(--space-4);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      transition: all var(--transition-fast);
      background-color: var(--bg-surface);

      &:hover {
        border-color: var(--border-strong);
      }

      &.assigned {
        border-color: var(--color-primary-border);
        background-color: var(--color-primary-light);
      }
    }

    .perm-checkbox-label {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      cursor: pointer;
      flex: 1;
    }

    .perm-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .perm-title-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .perm-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .perm-code {
      font-size: 11px;
      color: var(--color-primary);
    }

    .perm-desc {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      margin: 0;
    }

    .perm-empty {
      padding: var(--space-8);
      text-align: center;
      color: var(--text-muted);
      font-size: var(--font-size-sm);
    }
  `]
})
export class RoleDetailComponent implements OnInit {
  private readonly roleService = inject(RoleService);
  private readonly permissionService = inject(PermissionService);
  private readonly notificationService = inject(NotificationService);

  readonly id = input.required<string>(); // roleCode from route

  readonly role = signal<RoleResponse | null>(null);
  readonly allPermissions = signal<PermissionResponse[]>([]);
  readonly assignedPermissions = signal<string[]>([]);
  readonly permSearchText = signal<string>('');
  readonly updatingPerm = signal<string | null>(null);

  readonly overviewItems = signal<InfoItem[]>([]);

  ngOnInit(): void {
    this.loadRoleDetail();
    this.loadAllPermissions();
  }

  loadRoleDetail(): void {
    this.roleService.getRoleDetail({ roleCode: this.id() }).subscribe({
      next: (res) => {
        if (res.data) {
          const r = res.data;
          this.role.set(r);
          this.assignedPermissions.set(r.permissions || []);
          this.overviewItems.set([
            { label: 'Role Code', value: r.roleCode, isCode: true, copyable: true },
            { label: 'Role Name', value: r.roleName },
            { label: 'Description', value: r.description || 'None' },
            { label: 'Status', value: r.statusCode, isBadge: true },
            { label: 'Version', value: String(r.version) },
            { label: 'Created At', value: new Date(r.createdAt).toLocaleString() }
          ]);
        }
      },
      error: (err) => this.notificationService.error(err?.error?.message || 'Failed to load role details')
    });
  }

  loadAllPermissions(): void {
    this.permissionService.searchPermissions({ size: 100 }).subscribe({
      next: (res) => {
        if (res.data?.items) {
          this.allPermissions.set(res.data.items);
        }
      }
    });
  }

  isPermissionAssigned(permCode: string): boolean {
    return this.assignedPermissions().includes(permCode);
  }

  filteredPermissions(): PermissionResponse[] {
    const q = this.permSearchText().toLowerCase().trim();
    if (!q) return this.allPermissions();
    return this.allPermissions().filter(p =>
      p.permissionCode.toLowerCase().includes(q) ||
      p.permissionName.toLowerCase().includes(q) ||
      p.resourceCode.toLowerCase().includes(q)
    );
  }

  togglePermission(permCode: string): void {
    const isAssigned = this.isPermissionAssigned(permCode);
    this.updatingPerm.set(permCode);

    if (isAssigned) {
      this.roleService.revokePermission({ roleCode: this.id(), permissionCode: permCode }).subscribe({
        next: () => {
          this.assignedPermissions.update(list => list.filter(p => p !== permCode));
          this.updatingPerm.set(null);
          this.notificationService.success(`Revoked ${permCode} from ${this.id()}`);
        },
        error: (err) => {
          this.updatingPerm.set(null);
          this.notificationService.error(err?.error?.message || 'Failed to revoke permission');
        }
      });
    } else {
      this.roleService.assignPermission({ roleCode: this.id(), permissionCode: permCode }).subscribe({
        next: () => {
          this.assignedPermissions.update(list => [...list, permCode]);
          this.updatingPerm.set(null);
          this.notificationService.success(`Assigned ${permCode} to ${this.id()}`);
        },
        error: (err) => {
          this.updatingPerm.set(null);
          this.notificationService.error(err?.error?.message || 'Failed to assign permission');
        }
      });
    }
  }
}
