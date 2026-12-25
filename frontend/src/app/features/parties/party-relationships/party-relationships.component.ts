import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PartyService } from '../../../core/services/party.service';
import { NotificationService } from '../../../core/services/notification.service';
import {
  PartyRelation,
  PartyRelationSearchRequest,
  CreatePartyRelationRequest
} from '../../../core/models/party.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-party-relationships',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    FilterBarComponent,
    SearchBarComponent,
    StatusBadgeComponent,
    ModalComponent
  ],
  template: `
    <div class="party-relationships-page animate-fade-in">
      <app-page-header
        title="Party Relationship Network"
        subtitle="Role-aware commercial linkages, ownership structures, partner alliances, and brand agency representations"
        [breadcrumbs]="[
          { label: 'Dashboard', url: '/parties/dashboard' },
          { label: 'Parties', url: '/parties' },
          { label: 'Relationships' }
        ]"
      >
        <button type="button" class="btn btn-primary btn-sm" (click)="openCreateModal()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Establish Relationship
        </button>
      </app-page-header>

      @if (!isPlatformAdmin() && userPartyRef()) {
        <div class="scoping-alert surface-card">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="alert-icon-svg">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
          <span>Direct Relationship View: Showing commercial partnerships and associations linked directly to <strong>{{ userPartyRef() }}</strong></span>
        </div>
      }

      <!-- Filter Bar -->
      <app-filter-bar
        [hasActiveFilters]="!!searchText() || !!selectedRelationCode() || !!selectedStatus()"
        (reset)="onResetFilters()"
      >
        <div filters class="filters-group">
          <app-search-bar
            placeholder="Search by party ref ID..."
            [value]="searchText()"
            (searchChange)="onSearchChange($event)"
          ></app-search-bar>

          <select
            class="form-control form-select filter-select"
            [ngModel]="selectedRelationCode()"
            (ngModelChange)="onRelationFilterChange($event)"
            aria-label="Filter by Relationship Code"
          >
            <option value="">All Relationship Codes</option>
            <option value="OWNS">OWNS</option>
            <option value="SUBSIDIARY_OF">SUBSIDIARY_OF</option>
            <option value="MANAGES">MANAGES</option>
            <option value="REPRESENTS">REPRESENTS</option>
            <option value="PARTNERS_WITH">PARTNERS_WITH</option>
            <option value="SUPPLIES">SUPPLIES</option>
            <option value="CONTRACTS_WITH">CONTRACTS_WITH</option>
          </select>

          <select
            class="form-control form-select filter-select"
            [ngModel]="selectedStatus()"
            (ngModelChange)="onStatusFilterChange($event)"
            aria-label="Filter by Status"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="TERMINATED">TERMINATED</option>
          </select>
        </div>
      </app-filter-bar>

      <!-- Visual Graph Cards Grid -->
      @if (loading()) {
        <div class="loading-state surface-card">
          <div class="spinner"></div>
          <p>Querying relationship network graph...</p>
        </div>
      } @else if (relations().length === 0) {
        <div class="empty-state-card surface-card">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="empty-icon">
            <circle cx="18" cy="5" r="3"/>
            <circle cx="6" cy="12" r="3"/>
            <circle cx="18" cy="19" r="3"/>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
          </svg>
          <h3>No Relationships Found</h3>
          <p>No party connections match the selected filters. Use "Establish Relationship" to create one.</p>
        </div>
      } @else {
        <div class="relations-grid">
          @for (rel of relations(); track rel.referenceId) {
            <div class="relation-card surface-card">
              <!-- Header Bar of Card -->
              <div class="rel-card-header">
                <span class="rel-ref-id font-mono">{{ rel.referenceId }}</span>
                <div class="rel-header-badges">
                  <app-status-badge [status]="rel.statusCode"></app-status-badge>
                  <button
                    type="button"
                    class="btn-terminate"
                    *ngIf="rel.statusCode === 'ACTIVE'"
                    (click)="terminateRelation(rel)"
                    title="Terminate Relationship"
                  >
                    Terminate
                  </button>
                </div>
              </div>

              <!-- Visual Flow Connector Node-Link-Node -->
              <div class="network-connector-flow">
                <!-- Source Node -->
                <div class="party-node">
                  <div class="node-icon bg-source">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                    </svg>
                  </div>
                  <div class="node-meta">
                    <a [routerLink]="['/parties', rel.fromPartyReferenceId]" class="node-title">
                      {{ rel.fromPartyName || rel.fromPartyReferenceId }}
                    </a>
                    <span class="node-ref font-mono">{{ rel.fromPartyReferenceId }}</span>
                    <app-status-badge [status]="rel.fromRoleCode"></app-status-badge>
                  </div>
                </div>

                <!-- Directed Link -->
                <div class="link-connection">
                  <span class="link-code">{{ rel.relationCode }}</span>
                  <div class="link-line-wrapper">
                    <div class="link-line"></div>
                    <div class="link-arrow-head">&rarr;</div>
                  </div>
                  <span class="link-date">
                    {{ rel.effectiveFrom | date:'shortDate' }}
                  </span>
                </div>

                <!-- Target Node -->
                <div class="party-node">
                  <div class="node-icon bg-target">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="7" r="4"/>
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    </svg>
                  </div>
                  <div class="node-meta">
                    <a [routerLink]="['/parties', rel.toPartyReferenceId]" class="node-title">
                      {{ rel.toPartyName || rel.toPartyReferenceId }}
                    </a>
                    <span class="node-ref font-mono">{{ rel.toPartyReferenceId }}</span>
                    <app-status-badge [status]="rel.toRoleCode"></app-status-badge>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Establish Relationship Modal with Dry-Run Validation -->
      <app-modal
        [isOpen]="createModalOpen()"
        title="Establish Role-Aware Relationship"
        maxWidth="540px"
        (close)="createModalOpen.set(false)"
      >
        <div class="modal-form-content">
          <p class="modal-note">
            Creates a directional role-aware association between two platform participants.
          </p>

          <div class="form-group">
            <label for="fromPartyRef" class="form-label">
              Source Party Reference ID <span class="required">*</span>
            </label>
            <input
              id="fromPartyRef"
              type="text"
              class="form-control font-mono"
              placeholder="e.g. PTY20260926001"
              [(ngModel)]="newFromPartyRef"
              [readonly]="!isPlatformAdmin() && !!userPartyRef()"
              (ngModelChange)="onFormParamChange()"
            />
          </div>

          <div class="form-group">
            <label for="fromRole" class="form-label">Source Business Role</label>
            <select
              id="fromRole"
              class="form-control form-select"
              [(ngModel)]="newFromRole"
              (ngModelChange)="onFormParamChange()"
            >
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="SELLER">SELLER</option>
              <option value="PARTNER">PARTNER</option>
              <option value="CREATOR">CREATOR</option>
              <option value="INFLUENCER">INFLUENCER</option>
            </select>
          </div>

          <div class="form-group">
            <label for="relationCode" class="form-label">Relationship Semantics</label>
            <select
              id="relationCode"
              class="form-control form-select"
              [(ngModel)]="newRelationCode"
              (ngModelChange)="onFormParamChange()"
            >
              <option value="OWNS">OWNS &mdash; Corporate ownership</option>
              <option value="SUBSIDIARY_OF">SUBSIDIARY_OF &mdash; Branch subsidiary</option>
              <option value="MANAGES">MANAGES &mdash; Agency / Management</option>
              <option value="REPRESENTS">REPRESENTS &mdash; Legal / Commercial representation</option>
              <option value="PARTNERS_WITH">PARTNERS_WITH &mdash; Strategic partnership</option>
              <option value="SUPPLIES">SUPPLIES &mdash; Supplier / Vendor relationship</option>
              <option value="CONTRACTS_WITH">CONTRACTS_WITH &mdash; Contractual agreement</option>
            </select>
          </div>

          <div class="form-group">
            <label for="toPartyRef" class="form-label">
              Target Party Reference ID <span class="required">*</span>
            </label>
            <input
              id="toPartyRef"
              type="text"
              class="form-control font-mono"
              placeholder="e.g. PTY20260926002"
              [(ngModel)]="newToPartyRef"
              (ngModelChange)="onFormParamChange()"
            />
          </div>

          <div class="form-group">
            <label for="toRole" class="form-label">Target Business Role</label>
            <select
              id="toRole"
              class="form-control form-select"
              [(ngModel)]="newToRole"
              (ngModelChange)="onFormParamChange()"
            >
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="SELLER">SELLER</option>
              <option value="PARTNER">PARTNER</option>
              <option value="CREATOR">CREATOR</option>
              <option value="INFLUENCER">INFLUENCER</option>
            </select>
          </div>

          <!-- Dry-Run Validation Status Banner -->
          <div class="validation-preview-box" [ngClass]="validationBannerClass()">
            <div class="val-preview-header">
              <span class="val-title">Pre-Flight Business Validation:</span>
              <button
                type="button"
                class="btn-val-action"
                [disabled]="!newFromPartyRef || !newToPartyRef || validating()"
                (click)="runDryRunValidation()"
              >
                {{ validating() ? 'Checking...' : 'Run Dry-Run' }}
              </button>
            </div>
            @if (validationFeedback()) {
              <div class="val-message">{{ validationFeedback() }}</div>
            }
          </div>
        </div>

        <div footer class="modal-footer-btns">
          <button type="button" class="btn btn-secondary" (click)="createModalOpen.set(false)">Cancel</button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="submitting() || !newFromPartyRef || !newToPartyRef"
            (click)="confirmCreateRelation()"
          >
            {{ submitting() ? 'Establishing...' : 'Commit Relationship' }}
          </button>
        </div>
      </app-modal>
    </div>
  `,
  styles: [`
    .party-relationships-page {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      max-width: 1600px;
      margin: 0 auto;
    }

    .scoping-alert {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(16, 185, 129, 0.3);
      border-radius: var(--radius-lg);
      font-size: var(--font-size-sm);
      color: var(--text-primary);

      .alert-icon-svg {
        width: 18px;
        height: 18px;
        color: #10b981;
        flex-shrink: 0;
      }
    }

    .btn-icon-svg {
      width: 15px;
      height: 15px;
      margin-right: 6px;
    }

    .filters-group {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      width: 100%;
    }

    .filter-select {
      min-width: 160px;
      height: 38px;
    }

    .relations-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
      gap: var(--space-4);
    }

    .relation-card {
      padding: var(--space-5);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      transition: transform var(--transition-fast), box-shadow var(--transition-fast);

      &:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-md);
      }
    }

    .rel-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .rel-ref-id {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
    }

    .rel-header-badges {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .btn-terminate {
      background: none;
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #ef4444;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      cursor: pointer;

      &:hover {
        background: rgba(239, 68, 68, 0.1);
      }
    }

    .network-connector-flow {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-4);
      background: var(--bg-surface-elevated);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
    }

    .party-node {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex: 1;
      min-width: 0;
    }

    .node-icon {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      svg {
        width: 20px;
        height: 20px;
      }

      &.bg-source {
        background: var(--color-primary-light);
        color: var(--color-primary);
      }
      &.bg-target {
        background: rgba(168, 85, 247, 0.12);
        color: #a855f7;
      }
    }

    .node-meta {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }

    .node-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      text-decoration: none;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;

      &:hover {
        color: var(--color-primary);
      }
    }

    .node-ref {
      font-size: 11px;
      color: var(--text-secondary);
    }

    .link-connection {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 0 var(--space-2);
      flex-shrink: 0;
    }

    .link-code {
      font-size: 10px;
      font-weight: 700;
      color: #6366f1;
      background: rgba(99, 102, 241, 0.12);
      padding: 1px 6px;
      border-radius: var(--radius-sm);
      border: 1px solid rgba(99, 102, 241, 0.25);
    }

    .link-line-wrapper {
      display: flex;
      align-items: center;
      width: 60px;
    }

    .link-line {
      flex: 1;
      height: 2px;
      background: #6366f1;
    }

    .link-arrow-head {
      color: #6366f1;
      font-size: 14px;
      line-height: 1;
      margin-left: -2px;
    }

    .link-date {
      font-size: 10px;
      color: var(--text-secondary);
    }

    .modal-form-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .modal-note {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 0;
    }

    .validation-preview-box {
      padding: var(--space-3);
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface-elevated);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);

      &.val-valid {
        border-color: rgba(16, 185, 129, 0.4);
        background: rgba(16, 185, 129, 0.08);
        .val-message { color: #10b981; }
      }

      &.val-invalid {
        border-color: rgba(239, 68, 68, 0.4);
        background: rgba(239, 68, 68, 0.08);
        .val-message { color: #ef4444; }
      }
    }

    .val-preview-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .val-title {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .btn-val-action {
      background: none;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      font-size: 11px;
      padding: 2px 8px;
      cursor: pointer;
      color: var(--color-primary);

      &:hover {
        background: var(--color-primary-light);
      }
    }

    .val-message {
      font-size: var(--font-size-xs);
      line-height: 1.4;
    }

    .modal-footer-btns {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
    }

    .loading-state, .empty-state-card {
      padding: var(--space-8);
      text-align: center;
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
    }

    .empty-icon {
      width: 48px;
      height: 48px;
      color: var(--text-secondary);
      margin-bottom: var(--space-3);
    }

    .spinner {
      width: 32px;
      height: 32px;
      border: 3px solid var(--border-subtle);
      border-top-color: var(--color-primary);
      border-radius: 50%;
      margin: 0 auto var(--space-3);
      animation: spin 1s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class PartyRelationshipsComponent implements OnInit {
  private readonly partyService = inject(PartyService);
  private readonly notification = inject(NotificationService);

  readonly isPlatformAdmin = computed(() => this.partyService.isPlatformAdmin());
  readonly userPartyRef = signal<string | null>(null);

  readonly relations = signal<PartyRelation[]>([]);
  readonly loading = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly validating = signal<boolean>(false);

  // Filters
  readonly searchText = signal<string>('');
  readonly selectedRelationCode = signal<string>('');
  readonly selectedStatus = signal<string>('');

  // Modal
  readonly createModalOpen = signal<boolean>(false);

  newFromPartyRef = '';
  newFromRole = 'SELLER';
  newRelationCode = 'OWNS';
  newToPartyRef = '';
  newToRole = 'CUSTOMER';

  validationFeedback = signal<string | null>(null);
  isValid = signal<boolean | null>(null);

  ngOnInit(): void {
    this.partyService.getCurrentUserPartyReferenceId().subscribe(ref => {
      this.userPartyRef.set(ref);
      this.loadRelations();
    });
  }

  loadRelations(): void {
    this.loading.set(true);

    const isAdm = this.isPlatformAdmin();
    const userRef = this.userPartyRef() || this.partyService.currentUserPartyRef();
    const partyRef = !isAdm ? (userRef || undefined) : (this.searchText().trim() || undefined);

    const req: PartyRelationSearchRequest = {
      partyReferenceId: partyRef,
      relationCode: this.selectedRelationCode() || undefined,
      statusCode: this.selectedStatus() || undefined,
      page: 0,
      size: 50
    };

    this.partyService.searchRelations(req).subscribe({
      next: (res) => {
        if (res.data) {
          let items = res.data.items || res.data.content || [];
          if (!isAdm && userRef) {
            items = items.filter(r => r.fromPartyReferenceId === userRef || r.toPartyReferenceId === userRef);
            if (this.searchText().trim()) {
              const query = this.searchText().trim().toLowerCase();
              items = items.filter(r =>
                r.fromPartyReferenceId.toLowerCase().includes(query) ||
                r.toPartyReferenceId.toLowerCase().includes(query) ||
                (r.fromPartyName && r.fromPartyName.toLowerCase().includes(query)) ||
                (r.toPartyName && r.toPartyName.toLowerCase().includes(query))
              );
            }
          }
          this.relations.set(items);
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notification.error('Failed to load relationship graph', 'Network Error');
      }
    });
  }

  onSearchChange(text: string): void {
    this.searchText.set(text);
    this.loadRelations();
  }

  onRelationFilterChange(code: string): void {
    this.selectedRelationCode.set(code);
    this.loadRelations();
  }

  onStatusFilterChange(status: string): void {
    this.selectedStatus.set(status);
    this.loadRelations();
  }

  onResetFilters(): void {
    this.searchText.set('');
    this.selectedRelationCode.set('');
    this.selectedStatus.set('');
    this.loadRelations();
  }

  openCreateModal(): void {
    const userRef = this.userPartyRef() || this.partyService.currentUserPartyRef();
    this.newFromPartyRef = (!this.isPlatformAdmin() && userRef) ? userRef : '';
    this.validationFeedback.set(null);
    this.isValid.set(null);
    this.createModalOpen.set(true);
  }

  onFormParamChange(): void {
    this.validationFeedback.set(null);
    this.isValid.set(null);
  }

  runDryRunValidation(): void {
    if (this.newFromPartyRef === this.newToPartyRef) {
      this.isValid.set(false);
      this.validationFeedback.set('Self-relationships are prohibited by database constraint and platform rule.');
      return;
    }

    this.validating.set(true);
    const req = {
      fromPartyReferenceId: this.newFromPartyRef,
      fromRoleCode: this.newFromRole,
      toPartyReferenceId: this.newToPartyRef,
      toRoleCode: this.newToRole,
      relationCode: this.newRelationCode
    };

    this.partyService.validateRelation(req).subscribe({
      next: (res) => {
        this.validating.set(false);
        if (res.data?.valid) {
          this.isValid.set(true);
          this.validationFeedback.set('Validation passed! Roles and relationship rules are compliant.');
        } else {
          this.isValid.set(false);
          this.validationFeedback.set(res.data?.issues || 'Validation failed.');
        }
      },
      error: (err) => {
        this.validating.set(false);
        this.isValid.set(false);
        this.validationFeedback.set(err.error?.message || 'Validation request failed.');
      }
    });
  }

  validationBannerClass(): string {
    if (this.isValid() === true) return 'val-valid';
    if (this.isValid() === false) return 'val-invalid';
    return '';
  }

  confirmCreateRelation(): void {
    this.submitting.set(true);
    const req: CreatePartyRelationRequest = {
      fromPartyReferenceId: this.newFromPartyRef,
      fromRoleCode: this.newFromRole,
      toPartyReferenceId: this.newToPartyRef,
      toRoleCode: this.newToRole,
      relationCode: this.newRelationCode
    };

    this.partyService.createRelation(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.createModalOpen.set(false);
        this.notification.success('Role-aware relationship established successfully', 'Relationship Created');
        this.loadRelations();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to create relationship', 'Creation Error');
      }
    });
  }

  terminateRelation(rel: PartyRelation): void {
    this.partyService.updateRelationStatus(rel.referenceId, 'TERMINATED', 0).subscribe({
      next: () => {
        this.notification.success('Relationship terminated', 'Terminated');
        this.loadRelations();
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Failed to terminate relationship', 'Error');
      }
    });
  }
}
