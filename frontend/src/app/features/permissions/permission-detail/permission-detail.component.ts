import { Component, inject, OnInit, signal, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PermissionService } from '../../../core/services/permission.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PermissionResponse } from '../../../core/models/identity.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { InfoCardComponent, InfoItem } from '../../../shared/cards/info-card/info-card.component';

@Component({
  selector: 'app-permission-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, InfoCardComponent],
  template: `
    <div class="permission-detail-page animate-fade-in">
      <app-page-header
        [title]="permission()?.permissionName || id()"
        [subtitle]="'Permission Code: ' + id()"
        [breadcrumbs]="[
          { label: 'Dashboard', url: '/dashboard' },
          { label: 'Permissions', url: '/permissions' },
          { label: id() }
        ]"
      >
        <a routerLink="/permissions" class="btn btn-secondary">← Back to Permissions</a>
      </app-page-header>

      <app-info-card
        title="Permission Details"
        [items]="overviewItems()"
      ></app-info-card>
    </div>
  `,
  styles: [`
    .permission-detail-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }
  `]
})
export class PermissionDetailComponent implements OnInit {
  private readonly permissionService = inject(PermissionService);
  private readonly notificationService = inject(NotificationService);

  readonly id = input.required<string>(); // permissionCode

  readonly permission = signal<PermissionResponse | null>(null);
  readonly overviewItems = signal<InfoItem[]>([]);

  ngOnInit(): void {
    this.permissionService.getPermissionDetail({ permissionCode: this.id() }).subscribe({
      next: (res) => {
        if (res.data) {
          const p = res.data;
          this.permission.set(p);
          this.overviewItems.set([
            { label: 'Permission Code', value: p.permissionCode, isCode: true, copyable: true },
            { label: 'Permission Name', value: p.permissionName },
            { label: 'Target Resource', value: p.resourceCode, isCode: true },
            { label: 'Authorized Operation', value: p.operationCode, isCode: true },
            { label: 'Description', value: p.description || 'None' },
            { label: 'Status', value: p.statusCode, isBadge: true },
            { label: 'Version', value: String(p.version) },
            { label: 'Created At', value: new Date(p.createdAt).toLocaleString() }
          ]);
        }
      },
      error: (err) => this.notificationService.error(err?.error?.message || 'Failed to fetch permission details')
    });
  }
}
