import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { RoleResponse } from '../../../core/models/identity.models';
import { NotificationService } from '../../../core/services/notification.service';
import { RoleService } from '../../../core/services/role.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-role-list',
  standalone: true,
  imports: [
    RouterModule,
    ReactiveFormsModule,
    PageHeaderComponent,
    FilterBarComponent,
    SearchBarComponent,
    DataTableComponent,
    StatusBadgeComponent,
    ModalComponent,
    IconComponent,
  ],
  template: `
    <div class="page">
      <app-page-header title="Roles" subtitle="Named sets of permissions you can give to users.">
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">
          <app-icon name="plus" />
          Create role
        </button>
      </app-page-header>

      <app-data-table
        [columns]="columns"
        [data]="roles()"
        [loading]="loading()"
        [rowClickable]="true"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        [emptyTitle]="loadError() ? 'Roles could not be loaded' : 'No roles match'"
        [emptyDescription]="loadError() || 'Try a different name or clear the search.'"
        (rowClick)="open($event)"
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <app-filter-bar toolbar [hasActiveFilters]="!!searchText()" (reset)="onSearchChange('')">
          <app-search-bar
            filters
            placeholder="Role name or code"
            [value]="searchText()"
            (searchChange)="onSearchChange($event)"
          />
        </app-filter-bar>
        @if (loadError()) {
          <button emptyAction type="button" class="btn btn-secondary" (click)="loadRoles()">Try again</button>
        }

        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('roleName') {
              <a class="cell-main" [routerLink]="['/admin/roles', row.roleCode]" (click)="$event.stopPropagation()">{{
                val
              }}</a>
              <span class="cell-sub ref">{{ row.roleCode }}</span>
            }
            @case ('description') {
              <span class="description text-secondary">{{ val }}</span>
            }
            @case ('permissions') {
              {{ val?.length ?? 0 }}
            }
            @case ('statusCode') {
              <app-status-badge [status]="val" />
            }
          }
        </ng-template>
      </app-data-table>

      <app-modal
        [isOpen]="isCreateModalOpen()"
        title="Create role"
        maxWidth="500px"
        (close)="isCreateModalOpen.set(false)"
      >
        <form id="create-role" class="flex flex-col gap-5" [formGroup]="createRoleForm" (ngSubmit)="submitCreateRole()">
          <div class="form-group">
            <label for="roleName" class="form-label">Name<span class="required">*</span></label>
            <input
              id="roleName"
              type="text"
              class="form-control"
              placeholder="Order manager"
              formControlName="roleName"
              [class.is-invalid]="showError('roleName')"
            />
            @if (showError('roleName')) {
              <span class="form-error">{{ errorText('roleName', 'a name') }}</span>
            }
          </div>
          <div class="form-group">
            <label for="roleCode" class="form-label">Code<span class="required">*</span></label>
            <input
              id="roleCode"
              type="text"
              class="form-control font-mono"
              placeholder="ORDER_MANAGER"
              formControlName="roleCode"
              [class.is-invalid]="showError('roleCode')"
            />
            @if (showError('roleCode')) {
              <span class="form-error">{{ errorText('roleCode', 'a code') }}</span>
            } @else {
              <span class="form-hint">Identifies the role in the system. Saved in capitals.</span>
            }
          </div>
          <div class="form-group">
            <label for="desc" class="form-label">Description</label>
            <textarea
              id="desc"
              rows="3"
              class="form-control"
              formControlName="description"
              [class.is-invalid]="showError('description')"
            ></textarea>
            @if (showError('description')) {
              <span class="form-error">{{ errorText('description', 'a description') }}</span>
            } @else {
              <span class="form-hint">Shown when choosing roles for a user.</span>
            }
          </div>
        </form>
        <ng-container footer>
          <button type="button" class="btn btn-secondary" (click)="isCreateModalOpen.set(false)">Cancel</button>
          <button type="submit" form="create-role" class="btn btn-primary" [disabled]="submitting()">
            @if (submitting()) {
              <span class="spinner"></span>
            }
            Create role
          </button>
        </ng-container>
      </app-modal>
    </div>
  `,
  // On a phone the table scrolls instead of squeezing these to a word per line.
  styles: [
    `
      .description { display: block; min-width: 240px; }
      .ref { white-space: nowrap; }
    `,
  ],
})
export class RoleListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly roleService = inject(RoleService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly roles = signal<RoleResponse[]>([]);
  readonly loading = signal<boolean>(true);
  readonly loadError = signal<string>('');
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);
  readonly searchText = signal<string>('');

  readonly isCreateModalOpen = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly createRoleForm: FormGroup = this.fb.group({
    roleCode: ['', [Validators.required, Validators.maxLength(100)]],
    roleName: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.maxLength(500)]],
  });

  readonly columns: TableColumn[] = [
    { key: 'roleName', label: 'Role', width: '260px' },
    { key: 'description', label: 'Description' },
    { key: 'permissions', label: 'Permissions', width: '120px', align: 'right' },
    { key: 'statusCode', label: 'Status', width: '140px' },
  ];

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.roleService
      .searchRoles({ page: this.page(), size: this.size(), searchText: this.searchText() || undefined })
      .subscribe({
        next: (res) => {
          this.roles.set(res.data?.items ?? []);
          this.totalElements.set(res.data?.totalElements ?? 0);
          this.totalPages.set(res.data?.totalPages ?? 0);
          this.loading.set(false);
        },
        error: (err) => {
          this.roles.set([]);
          this.loadError.set(err?.error?.message || 'The server did not respond.');
          this.loading.set(false);
        },
      });
  }

  onSearchChange(term: string): void {
    this.searchText.set(term);
    this.page.set(0);
    this.loadRoles();
  }

  onPageChange(p: number): void {
    this.page.set(p);
    this.loadRoles();
  }

  onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadRoles();
  }

  open(role: RoleResponse): void {
    this.router.navigate(['/admin/roles', role.roleCode]);
  }

  showError(name: string): boolean {
    const control = this.createRoleForm.controls[name];
    return control.touched && control.invalid;
  }

  errorText(name: string, what: string): string {
    const max = this.createRoleForm.controls[name].errors?.['maxlength'];
    return max ? `Use ${max.requiredLength} characters or fewer.` : `Enter ${what}.`;
  }

  openCreateModal(): void {
    this.createRoleForm.reset();
    this.isCreateModalOpen.set(true);
  }

  submitCreateRole(): void {
    if (this.submitting()) return;
    if (this.createRoleForm.invalid) {
      this.createRoleForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const { roleCode, roleName, description } = this.createRoleForm.value;
    this.roleService.createRole({ roleCode, roleName, description }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.isCreateModalOpen.set(false);
        this.notificationService.success(`Open ${roleName} to choose its permissions`, 'Role created');
        this.loadRoles();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notificationService.error(err?.error?.message || 'The role could not be created');
      },
    });
  }
}
