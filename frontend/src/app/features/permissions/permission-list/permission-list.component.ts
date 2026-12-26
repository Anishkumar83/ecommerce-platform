import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PermissionResponse } from '../../../core/models/identity.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PermissionService } from '../../../core/services/permission.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { loadAllPermissions, matchesPermission, PermissionGroupsComponent } from '../permission-groups.component';

@Component({
  selector: 'app-permission-list',
  standalone: true,
  imports: [
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    PageHeaderComponent,
    FilterBarComponent,
    SearchBarComponent,
    PermissionGroupsComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    SkeletonComponent,
    ModalComponent,
    IconComponent,
    LabelPipe,
  ],
  template: `
    <div class="page">
      <app-page-header title="Permissions" subtitle="Single actions that roles can allow, grouped by what they act on.">
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">
          <app-icon name="plus" />
          Create permission
        </button>
      </app-page-header>

      <div class="panel">
        <app-filter-bar [hasActiveFilters]="!!searchText() || !!selectedResource()" (reset)="onResetFilters()">
          <ng-container filters>
            <app-search-bar placeholder="Name or code" [value]="searchText()" (searchChange)="searchText.set($event)" />
            <select
              class="form-control form-select"
              [ngModel]="selectedResource()"
              (ngModelChange)="selectedResource.set($event)"
              aria-label="Resource"
            >
              <option value="">Any resource</option>
              @for (resource of resources(); track resource) {
                <option [value]="resource">{{ resource | label }}</option>
              }
            </select>
          </ng-container>
        </app-filter-bar>

        @if (loading()) {
          <div class="panel-body"><app-skeleton [lines]="8" height="1.5rem" gap="16px" /></div>
        } @else if (loadError()) {
          <app-empty-state title="Permissions could not be loaded" [description]="loadError()">
            <button type="button" class="btn btn-secondary" (click)="loadPermissions()">Try again</button>
          </app-empty-state>
        } @else if (!filtered().length) {
          <app-empty-state title="No permissions match" description="Try a different name or clear the filters." />
        } @else {
          <app-permission-groups [permissions]="filtered()">
            <ng-template let-permission>
              <div class="flex flex-wrap items-start justify-between gap-1">
                <div>
                  <a class="cell-main" [routerLink]="['/admin/permissions', permission.permissionCode]">{{
                    permission.permissionName
                  }}</a>
                  <span class="cell-sub">{{ permission.description }}</span>
                </div>
                <span class="flex items-center gap-4">
                  @if (permission.statusCode !== 'ACTIVE') {
                    <app-status-badge [status]="permission.statusCode" />
                  }
                  <span class="ref">{{ permission.permissionCode }}</span>
                </span>
              </div>
            </ng-template>
          </app-permission-groups>
        }
      </div>

      <app-modal
        [isOpen]="isCreateModalOpen()"
        title="Create permission"
        maxWidth="560px"
        (close)="isCreateModalOpen.set(false)"
      >
        <form id="create-permission" class="form-fields" [formGroup]="createPermForm" (ngSubmit)="submitCreatePermission()">
          <div class="form-group field-wide">
            <label for="permName" class="form-label">Name<span class="required">*</span></label>
            <input
              id="permName"
              type="text"
              class="form-control"
              formControlName="permissionName"
              [class.is-invalid]="showError('permissionName')"
            />
            @if (showError('permissionName')) {
              <span class="form-error">{{ errorText('permissionName', 'a name') }}</span>
            }
          </div>
          <div class="form-group">
            <label for="resCode" class="form-label">Resource<span class="required">*</span></label>
            <input
              id="resCode"
              type="text"
              class="form-control font-mono"
              placeholder="ORDER"
              formControlName="resourceCode"
              [class.is-invalid]="showError('resourceCode')"
            />
            @if (showError('resourceCode')) {
              <span class="form-error">{{ errorText('resourceCode', 'what the permission acts on') }}</span>
            }
          </div>
          <div class="form-group">
            <label for="opCode" class="form-label">Action<span class="required">*</span></label>
            <input
              id="opCode"
              type="text"
              class="form-control font-mono"
              placeholder="CANCEL"
              formControlName="operationCode"
              [class.is-invalid]="showError('operationCode')"
            />
            @if (showError('operationCode')) {
              <span class="form-error">{{ errorText('operationCode', 'the action it allows') }}</span>
            }
          </div>
          <div class="form-group field-wide">
            <label for="permCode" class="form-label">Code<span class="required">*</span></label>
            <input
              id="permCode"
              type="text"
              class="form-control font-mono"
              placeholder="ORDER_CANCEL"
              formControlName="permissionCode"
              [class.is-invalid]="showError('permissionCode')"
            />
            @if (showError('permissionCode')) {
              <span class="form-error">{{ errorText('permissionCode', 'a code') }}</span>
            } @else {
              <span class="form-hint">Usually the resource and the action, joined by an underscore.</span>
            }
          </div>
          <div class="form-group field-wide">
            <label for="permDesc" class="form-label">Description</label>
            <textarea
              id="permDesc"
              rows="3"
              class="form-control"
              formControlName="description"
              [class.is-invalid]="showError('description')"
            ></textarea>
            @if (showError('description')) {
              <span class="form-error">{{ errorText('description', 'a description') }}</span>
            }
          </div>
        </form>
        <ng-container footer>
          <button type="button" class="btn btn-secondary" (click)="isCreateModalOpen.set(false)">Cancel</button>
          <button type="submit" form="create-permission" class="btn btn-primary" [disabled]="submitting()">
            @if (submitting()) {
              <span class="spinner"></span>
            }
            Create permission
          </button>
        </ng-container>
      </app-modal>
    </div>
  `,
})
export class PermissionListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly permissionService = inject(PermissionService);
  private readonly notificationService = inject(NotificationService);

  readonly permissions = signal<PermissionResponse[]>([]);
  readonly loading = signal<boolean>(true);
  readonly loadError = signal<string>('');
  readonly searchText = signal<string>('');
  readonly selectedResource = signal<string>('');

  readonly resources = computed(() => [...new Set(this.permissions().map((p) => p.resourceCode))].sort());
  // Filtered here because the search endpoint ignores resourceCode.
  readonly filtered = computed(() =>
    this.permissions().filter(
      (p) =>
        (!this.selectedResource() || p.resourceCode === this.selectedResource()) &&
        matchesPermission(p, this.searchText()),
    ),
  );

  readonly isCreateModalOpen = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly createPermForm: FormGroup = this.fb.group({
    permissionCode: ['', [Validators.required, Validators.maxLength(150)]],
    permissionName: ['', [Validators.required, Validators.maxLength(150)]],
    resourceCode: ['', [Validators.required, Validators.maxLength(100)]],
    operationCode: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.loadPermissions();
  }

  loadPermissions(): void {
    this.loading.set(true);
    this.loadError.set('');
    loadAllPermissions(this.permissionService).subscribe({
      next: (items) => {
        this.permissions.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(err?.error?.message || 'The server did not respond.');
        this.loading.set(false);
      },
    });
  }

  onResetFilters(): void {
    this.searchText.set('');
    this.selectedResource.set('');
  }

  showError(name: string): boolean {
    const control = this.createPermForm.controls[name];
    return control.touched && control.invalid;
  }

  errorText(name: string, what: string): string {
    const max = this.createPermForm.controls[name].errors?.['maxlength'];
    return max ? `Use ${max.requiredLength} characters or fewer.` : `Enter ${what}.`;
  }

  openCreateModal(): void {
    this.createPermForm.reset();
    this.isCreateModalOpen.set(true);
  }

  submitCreatePermission(): void {
    if (this.submitting()) return;
    if (this.createPermForm.invalid) {
      this.createPermForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.permissionService.createPermission(this.createPermForm.value).subscribe({
      next: () => {
        this.submitting.set(false);
        this.isCreateModalOpen.set(false);
        this.notificationService.success(`${this.createPermForm.value.permissionName} created`, 'Permission created');
        this.loadPermissions();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notificationService.error(err?.error?.message || 'The permission could not be created');
      },
    });
  }
}
