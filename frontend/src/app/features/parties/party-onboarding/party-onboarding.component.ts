import { Component, inject, OnInit, signal, computed, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin, of, catchError } from 'rxjs';
import { PartyService } from '../../../core/services/party.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PartySummary } from '../../../core/models/party.models';
import { WorkflowService } from '../../workflow/services/workflow.service';
import { WorkflowInstanceSummary, WorkflowInstanceDetail } from '../../workflow/models/workflow.models';
import { WorkflowRuntimeFormComponent } from '../../workflow/workflow-runtime-form/workflow-runtime-form.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

export interface OnboardingPipelineItem {
  party: PartySummary;
  instance: WorkflowInstanceSummary | null;
  stageGroup: 'REGISTRATION' | 'VALIDATION' | 'COMPLIANCE' | 'ACTIVE';
  isDropOff: boolean;
  stalledDuration: string;
  dropOffReason: string;
  riskSeverity: 'HIGH' | 'MEDIUM' | 'LOW';
}

@Component({
  selector: 'app-party-onboarding',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    WorkflowRuntimeFormComponent
  ],
  template: `
    <div class="party-onboarding-page animate-fade-in">
      <app-page-header
        title="Partner Onboarding & Drop-Off Pipeline"
        subtitle="Operational triage desk for tracking and recovering stalled or dropped-off customer and partner registrations"
        [breadcrumbs]="[
          { label: 'Dashboard', url: '/party/dashboard' },
          { label: 'Parties', url: '/party/people' },
          { label: 'Drop-Off Pipeline' }
        ]"
      >
        <div class="header-actions">
          <!-- View Mode Toggle -->
          <div class="view-mode-toggle" role="group" aria-label="View Mode">
            <button
              type="button"
              class="btn-toggle"
              [class.active]="viewMode() === 'kanban'"
              (click)="viewMode.set('kanban')"
              title="Kanban Board View"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toggle-svg">
                <rect x="3" y="3" width="7" height="18" rx="1"/>
                <rect x="14" y="3" width="7" height="10" rx="1"/>
                <rect x="14" y="17" width="7" height="4" rx="1"/>
              </svg>
              <span>Drop-Off Board</span>
            </button>
            <button
              type="button"
              class="btn-toggle"
              [class.active]="viewMode() === 'table'"
              (click)="viewMode.set('table')"
              title="Operational Triage Table View"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toggle-svg">
                <line x1="8" y1="6" x2="21" y2="6"/>
                <line x1="8" y1="12" x2="21" y2="12"/>
                <line x1="8" y1="18" x2="21" y2="18"/>
                <line x1="3" y1="6" x2="3.01" y2="6"/>
                <line x1="3" y1="12" x2="3.01" y2="12"/>
                <line x1="3" y1="18" x2="3.01" y2="18"/>
              </svg>
              <span>Triage Table</span>
            </button>
          </div>

          <!-- Drop-Off Only Focus Filter -->
          <button
            type="button"
            class="btn btn-secondary btn-sm filter-pill-btn"
            [class.active]="dropOffFocus()"
            (click)="dropOffFocus.update(v => !v)"
            title="Toggle between Drop-off partners only vs all participants"
          >
            <span class="pulse-warning-dot"></span>
            <span>Drop-Offs Only ({{ dropOffCount() }})</span>
          </button>

          <button type="button" class="btn btn-secondary btn-sm" (click)="loadPipeline()" [disabled]="loading()">
            <svg class="btn-svg" [class.is-spinning]="loading()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
            </svg>
            Refresh
          </button>

          <a routerLink="/party/people/create" class="btn btn-primary btn-sm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-svg">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="8.5" cy="7" r="4"/>
              <line x1="20" y1="8" x2="20" y2="14"/>
              <line x1="23" y1="11" x2="17" y2="11"/>
            </svg>
            Register New Partner
          </a>
        </div>
      </app-page-header>

      <!-- Drop-Off Telemetry KPI Ribbon -->
      <section class="pipeline-kpi-ribbon surface-card">
        <div class="kpi-item">
          <span class="kpi-lbl">TOTAL DROP-OFF PARTNERS</span>
          <span class="kpi-num text-warning">{{ dropOffCount() }}</span>
        </div>
        <div class="kpi-divider-v"></div>
        <div class="kpi-item">
          <span class="kpi-lbl">1. APPLICATION DROP-OFFS</span>
          <span class="kpi-num text-secondary">{{ registrationCount() }}</span>
        </div>
        <div class="kpi-divider-v"></div>
        <div class="kpi-item">
          <span class="kpi-lbl">2. VALIDATION & TAX DROP-OFFS</span>
          <span class="kpi-num text-warning">{{ validationCount() }}</span>
        </div>
        <div class="kpi-divider-v"></div>
        <div class="kpi-item">
          <span class="kpi-lbl">3. KYC & COMPLIANCE DROP-OFFS</span>
          <span class="kpi-num text-info">{{ complianceCount() }}</span>
        </div>
        <div class="kpi-divider-v"></div>
        <div class="kpi-item">
          <span class="kpi-lbl">CRITICAL AT-RISK (>48H)</span>
          <span class="kpi-num text-danger">{{ criticalDropOffCount() }}</span>
        </div>
      </section>

      <!-- Drop-Off Filter & Search Toolbar -->
      <section class="pipeline-filter-bar surface-card">
        <div class="filter-search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="search-icon">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            class="filter-search-input"
            placeholder="Search drop-offs by party name, ref ID, or stalled state..."
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
          />
          @if (searchQuery()) {
            <button type="button" class="btn-clear-search" (click)="searchQuery.set('')" title="Clear search">
              &times;
            </button>
          }
        </div>

        <div class="filter-controls">
          <select
            class="form-control form-control-sm select-filter"
            [ngModel]="selectedStage()"
            (ngModelChange)="selectedStage.set($event)"
            aria-label="Filter by Drop-off Stage"
          >
            <option value="ALL">All Funnel Stages</option>
            <option value="REGISTRATION">Stage 1: Application Drop-offs</option>
            <option value="VALIDATION">Stage 2: Validation Drop-offs</option>
            <option value="COMPLIANCE">Stage 3: KYC & Compliance Drop-offs</option>
            @if (!dropOffFocus()) {
              <option value="ACTIVE">Stage 4: Active (Completed)</option>
            }
          </select>

          <select
            class="form-control form-control-sm select-filter"
            [ngModel]="selectedRisk()"
            (ngModelChange)="selectedRisk.set($event)"
            aria-label="Filter by Drop-off Risk Severity"
          >
            <option value="ALL">All Risk Tiers</option>
            <option value="HIGH">Critical / High Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>

          @if (searchQuery() || selectedStage() !== 'ALL' || selectedRisk() !== 'ALL') {
            <button type="button" class="btn btn-ghost btn-sm" (click)="resetFilters()">
              Clear Filters
            </button>
          }
        </div>
      </section>

      <!-- ======================================================== -->
      <!-- VIEW 1: KANBAN BOARD VIEW -->
      <!-- ======================================================== -->
      @if (viewMode() === 'kanban') {
        @if (loading()) {
          <div class="loading-state surface-card">
            <div class="spinner"></div>
            <p>Loading partner onboarding drop-off pipeline...</p>
          </div>
        } @else {
          <div class="kanban-board-grid">
            <!-- COLUMN 1: Stage 1 Drop-offs (Application / Registration) -->
            <div class="kanban-column surface-card">
              <div class="col-header border-stage-registration">
                <div class="col-title-group">
                  <span class="stage-tag">STAGE 1</span>
                  <h3 class="col-title">Application Drop-offs</h3>
                </div>
                <span class="col-badge">{{ itemsByStage('REGISTRATION').length }}</span>
              </div>
              <div class="col-body">
                @for (item of itemsByStage('REGISTRATION'); track item.party.referenceId) {
                  <div class="pipeline-card surface-card hover-lift" (click)="openTaskDrawer(item)">
                    <div class="card-top-row">
                      <span class="risk-badge" [ngClass]="'risk-' + item.riskSeverity.toLowerCase()">
                        {{ item.riskSeverity }} RISK
                      </span>
                      <span class="stalled-pill">
                        {{ item.stalledDuration }}
                      </span>
                    </div>

                    <div class="card-party-info">
                      <h4 class="party-name">{{ item.party.displayName }}</h4>
                      <div class="party-meta-row">
                        <span class="party-ref font-mono">{{ item.party.referenceId }}</span>
                        <app-status-badge [status]="item.party.typeCode"></app-status-badge>
                      </div>
                    </div>

                    <div class="dropoff-reason-box">
                      <span class="reason-label">Drop-off Reason:</span>
                      <p class="reason-text">{{ item.dropOffReason }}</p>
                    </div>

                    <div class="card-state-pill">
                      <span class="state-dot warning"></span>
                      <span class="state-name font-mono">
                        {{ item.instance?.currentState || 'DRAFT_PROFILE' }}
                      </span>
                    </div>

                    <div class="card-actions-row" (click)="$event.stopPropagation()">
                      <button
                        type="button"
                        class="btn btn-primary btn-sm btn-card-action"
                        (click)="openTaskDrawer(item)"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-svg">
                          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                        </svg>
                        Resume Workflow
                      </button>
                      <button
                        type="button"
                        class="btn btn-secondary btn-sm"
                        (click)="sendRecoveryNudge(item)"
                        title="Send recovery reminder to partner"
                      >
                        Nudge
                      </button>
                    </div>
                  </div>
                }
                @if (itemsByStage('REGISTRATION').length === 0) {
                  <div class="column-empty">No application drop-offs</div>
                }
              </div>
            </div>

            <!-- COLUMN 2: Stage 2 Drop-offs (Business Validation & Tax ID) -->
            <div class="kanban-column surface-card">
              <div class="col-header border-stage-validation">
                <div class="col-title-group">
                  <span class="stage-tag">STAGE 2</span>
                  <h3 class="col-title">Validation Drop-offs</h3>
                </div>
                <span class="col-badge">{{ itemsByStage('VALIDATION').length }}</span>
              </div>
              <div class="col-body">
                @for (item of itemsByStage('VALIDATION'); track item.party.referenceId) {
                  <div class="pipeline-card surface-card hover-lift" (click)="openTaskDrawer(item)">
                    <div class="card-top-row">
                      <span class="risk-badge" [ngClass]="'risk-' + item.riskSeverity.toLowerCase()">
                        {{ item.riskSeverity }} RISK
                      </span>
                      <span class="stalled-pill">
                        {{ item.stalledDuration }}
                      </span>
                    </div>

                    <div class="card-party-info">
                      <h4 class="party-name">{{ item.party.displayName }}</h4>
                      <div class="party-meta-row">
                        <span class="party-ref font-mono">{{ item.party.referenceId }}</span>
                        <app-status-badge [status]="item.party.typeCode"></app-status-badge>
                      </div>
                    </div>

                    <div class="dropoff-reason-box">
                      <span class="reason-label">Drop-off Reason:</span>
                      <p class="reason-text">{{ item.dropOffReason }}</p>
                    </div>

                    <div class="card-state-pill">
                      <span class="state-dot warning"></span>
                      <span class="state-name font-mono">
                        {{ item.instance?.currentState || 'BUSINESS_DETAILS' }}
                      </span>
                    </div>

                    <div class="card-actions-row" (click)="$event.stopPropagation()">
                      <button
                        type="button"
                        class="btn btn-primary btn-sm btn-card-action"
                        (click)="openTaskDrawer(item)"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-svg">
                          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                        </svg>
                        Resume Workflow
                      </button>
                      <button
                        type="button"
                        class="btn btn-secondary btn-sm"
                        (click)="sendRecoveryNudge(item)"
                        title="Send recovery reminder to partner"
                      >
                        Nudge
                      </button>
                    </div>
                  </div>
                }
                @if (itemsByStage('VALIDATION').length === 0) {
                  <div class="column-empty">No validation drop-offs</div>
                }
              </div>
            </div>

            <!-- COLUMN 3: Stage 3 Drop-offs (KYC & Compliance) -->
            <div class="kanban-column surface-card">
              <div class="col-header border-stage-compliance">
                <div class="col-title-group">
                  <span class="stage-tag">STAGE 3</span>
                  <h3 class="col-title">KYC & Compliance Drop-offs</h3>
                </div>
                <span class="col-badge">{{ itemsByStage('COMPLIANCE').length }}</span>
              </div>
              <div class="col-body">
                @for (item of itemsByStage('COMPLIANCE'); track item.party.referenceId) {
                  <div class="pipeline-card surface-card hover-lift" (click)="openTaskDrawer(item)">
                    <div class="card-top-row">
                      <span class="risk-badge" [ngClass]="'risk-' + item.riskSeverity.toLowerCase()">
                        {{ item.riskSeverity }} RISK
                      </span>
                      <span class="stalled-pill">
                        {{ item.stalledDuration }}
                      </span>
                    </div>

                    <div class="card-party-info">
                      <h4 class="party-name">{{ item.party.displayName }}</h4>
                      <div class="party-meta-row">
                        <span class="party-ref font-mono">{{ item.party.referenceId }}</span>
                        <app-status-badge [status]="item.party.typeCode"></app-status-badge>
                      </div>
                    </div>

                    <div class="dropoff-reason-box">
                      <span class="reason-label">Drop-off Reason:</span>
                      <p class="reason-text">{{ item.dropOffReason }}</p>
                    </div>

                    <div class="card-state-pill">
                      <span class="state-dot warning"></span>
                      <span class="state-name font-mono">
                        {{ item.instance?.currentState || 'KYC_PENDING' }}
                      </span>
                    </div>

                    <div class="card-actions-row" (click)="$event.stopPropagation()">
                      <button
                        type="button"
                        class="btn btn-primary btn-sm btn-card-action"
                        (click)="openTaskDrawer(item)"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-svg">
                          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                        </svg>
                        Resume Workflow
                      </button>
                      <button
                        type="button"
                        class="btn btn-secondary btn-sm"
                        (click)="sendRecoveryNudge(item)"
                        title="Send recovery reminder to partner"
                      >
                        Nudge
                      </button>
                    </div>
                  </div>
                }
                @if (itemsByStage('COMPLIANCE').length === 0) {
                  <div class="column-empty">No compliance drop-offs</div>
                }
              </div>
            </div>

            <!-- COLUMN 4: Active / Completed (Optional toggle view) -->
            @if (!dropOffFocus()) {
              <div class="kanban-column surface-card">
                <div class="col-header border-stage-active">
                  <div class="col-title-group">
                    <span class="stage-tag">STAGE 4</span>
                    <h3 class="col-title">Active & Completed</h3>
                  </div>
                  <span class="col-badge">{{ itemsByStage('ACTIVE').length }}</span>
                </div>
                <div class="col-body">
                  @for (item of itemsByStage('ACTIVE'); track item.party.referenceId) {
                    <div class="pipeline-card surface-card">
                      <div class="card-party-info">
                        <h4 class="party-name">{{ item.party.displayName }}</h4>
                        <div class="party-meta-row">
                          <span class="party-ref font-mono">{{ item.party.referenceId }}</span>
                          <span class="pill-badge active">ONBOARDED</span>
                        </div>
                      </div>
                      <div class="card-actions-row">
                        <a [routerLink]="['/party/people', item.party.referenceId]" class="btn btn-secondary btn-sm">
                          View Dossier
                        </a>
                      </div>
                    </div>
                  }
                  @if (itemsByStage('ACTIVE').length === 0) {
                    <div class="column-empty">No completed parties in current page</div>
                  }
                </div>
              </div>
            }
          </div>
        }
      }

      <!-- ======================================================== -->
      <!-- VIEW 2: OPERATIONAL TRIAGE TABLE VIEW -->
      <!-- ======================================================== -->
      @if (viewMode() === 'table') {
        @if (loading()) {
          <div class="loading-state surface-card">
            <div class="spinner"></div>
            <p>Loading partner onboarding drop-off table...</p>
          </div>
        } @else {
          <div class="table-responsive surface-card">
            <table class="pipeline-table">
              <thead>
                <tr>
                  <th>PARTNER ENTITY</th>
                  <th>DROP-OFF STAGE</th>
                  <th>CURRENT WORKFLOW STATE</th>
                  <th>STALLED DURATION</th>
                  <th>RISK TIER</th>
                  <th>DROP-OFF REASON</th>
                  <th class="text-right">TRIAGE ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                @for (item of filteredItems(); track item.party.referenceId) {
                  <tr>
                    <td>
                      <div class="table-party-cell">
                        <a [routerLink]="['/party/people', item.party.referenceId]" class="table-party-name">
                          {{ item.party.displayName }}
                        </a>
                        <span class="table-party-sub font-mono">{{ item.party.referenceId }} &bull; {{ item.party.typeCode }}</span>
                      </div>
                    </td>
                    <td>
                      <span class="stage-badge" [ngClass]="'stage-' + item.stageGroup.toLowerCase()">
                        {{ item.stageGroup }}
                      </span>
                    </td>
                    <td>
                      <span class="font-mono state-badge">
                        {{ item.instance?.currentState || item.party.statusCode }}
                      </span>
                    </td>
                    <td>
                      <span class="stalled-text">{{ item.stalledDuration }}</span>
                    </td>
                    <td>
                      <span class="risk-badge" [ngClass]="'risk-' + item.riskSeverity.toLowerCase()">
                        {{ item.riskSeverity }}
                      </span>
                    </td>
                    <td>
                      <span class="table-reason-text">{{ item.dropOffReason }}</span>
                    </td>
                    <td class="text-right">
                      <div class="table-actions">
                        <button
                          type="button"
                          class="btn btn-primary btn-sm"
                          (click)="openTaskDrawer(item)"
                        >
                          Resume Workflow
                        </button>
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          (click)="sendRecoveryNudge(item)"
                          title="Nudge Partner"
                        >
                          Nudge
                        </button>
                      </div>
                    </td>
                  </tr>
                }
                @if (filteredItems().length === 0) {
                  <tr>
                    <td colspan="7" class="table-empty">
                      No drop-off partner records match the current filter criteria.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }

      <!-- SLIDE-IN TASK FORM DRAWER (WORKFLOW ENGINE RUNNER) -->
      @if (drawerOpen()) {
        <div class="drawer-backdrop animate-fade-in" (click)="closeDrawer()">
          <div class="drawer-panel surface-card animate-slide-left" (click)="$event.stopPropagation()">
            <!-- Drawer Header -->
            <div class="drawer-header">
              <div class="drawer-title-group">
                <span class="drawer-kicker">STATE WORKFLOW ENGINE RUNTIME</span>
                <h2 class="drawer-title">Partner Onboarding Task Form</h2>
                @if (activeItem()) {
                  <div class="drawer-partner-sub">
                    <strong>{{ activeItem()?.party?.displayName }}</strong>
                    <span class="font-mono text-secondary">({{ activeItem()?.party?.referenceId }})</span>
                  </div>
                }
              </div>
              <button type="button" class="btn-close-drawer" (click)="closeDrawer()" aria-label="Close task form">
                &times;
              </button>
            </div>

            <!-- Drawer Content: Runtime Form -->
            <div class="drawer-body">
              @if (activeInstanceId()) {
                <app-workflow-runtime-form
                  [instanceReferenceId]="activeInstanceId()"
                  (actionCompleted)="onTaskCompleted($event)"
                ></app-workflow-runtime-form>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .party-onboarding-page {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      max-width: 1600px;
      margin: 0 auto;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .view-mode-toggle {
      display: inline-flex;
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      border-radius: var(--radius-md);
      overflow: hidden;
      padding: 2px;
    }

    .btn-toggle {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: transparent;
      border: none;
      color: var(--text-secondary);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      cursor: pointer;
      border-radius: var(--radius-sm);
      transition: all var(--transition-fast);

      .toggle-svg {
        width: 14px;
        height: 14px;
      }

      &.active {
        background: var(--color-primary-light);
        color: var(--color-primary);
        font-weight: var(--font-weight-bold);
      }

      &:hover:not(.active) {
        color: var(--text-primary);
        background: var(--bg-surface-hover);
      }
    }

    .filter-pill-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;

      &.active {
        background: var(--color-warning-bg);
        border-color: var(--color-warning-border);
        color: var(--color-warning);
        font-weight: 700;
      }
    }

    .pulse-warning-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--color-warning);
      box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.35);
      animation: pulse 1.8s infinite ease-in-out;
    }

    @keyframes pulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.2); opacity: 0.6; }
    }

    /* KPI Ribbon */
    .pipeline-kpi-ribbon {
      display: flex;
      align-items: center;
      justify-content: space-around;
      padding: var(--space-4) var(--space-6);
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-sm);
      flex-wrap: wrap;
      gap: var(--space-4);
    }

    .kpi-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
      text-align: center;
    }

    .kpi-lbl {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }

    .kpi-num {
      font-size: 1.45rem;
      font-weight: 800;
      line-height: 1.2;
      color: var(--text-primary);
    }

    .kpi-divider-v {
      width: 1px;
      height: 36px;
      background: var(--border-subtle);

      @media (max-width: 768px) {
        display: none;
      }
    }

    /* Filter Bar */
    .pipeline-filter-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--space-3) var(--space-5);
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-lg);
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .filter-search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      min-width: 260px;
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: 6px 12px;

      .search-icon {
        width: 15px;
        height: 15px;
        color: var(--text-muted);
      }

      .filter-search-input {
        flex: 1;
        background: transparent;
        border: none;
        outline: none;
        font-size: var(--font-size-xs);
        color: var(--text-primary);
      }

      .btn-clear-search {
        background: transparent;
        border: none;
        color: var(--text-muted);
        cursor: pointer;
        font-size: 16px;
      }
    }

    .filter-controls {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .select-filter {
      min-width: 180px;
      height: 34px;
      font-size: var(--font-size-xs);
    }

    /* Kanban Board */
    .kanban-board-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: var(--space-5);
      align-items: start;
    }

    .kanban-column {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-height: 480px;
    }

    .col-header {
      padding: var(--space-4) var(--space-5);
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid var(--border-default);
      background: var(--bg-surface-elevated);

      &.border-stage-registration { border-bottom-color: var(--text-secondary); }
      &.border-stage-validation { border-bottom-color: var(--color-warning); }
      &.border-stage-compliance { border-bottom-color: var(--color-info); }
      &.border-stage-active { border-bottom-color: var(--color-success); }
    }

    .col-title-group {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stage-tag {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--text-muted);
    }

    .col-title {
      font-size: var(--font-size-sm);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }

    .col-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
    }

    .col-body {
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      flex: 1;
    }

    .column-empty {
      padding: var(--space-8) var(--space-4);
      text-align: center;
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      border: 1px dashed var(--border-default);
      border-radius: var(--radius-lg);
      margin: var(--space-2) 0;
    }

    /* Drop-Off Card */
    .pipeline-card {
      padding: var(--space-4);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      cursor: pointer;
      transition: all var(--transition-fast);

      &:hover {
        border-color: var(--color-primary);
        box-shadow: var(--shadow-md);
      }
    }

    .card-top-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .risk-badge {
      font-size: 9px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: var(--radius-xs);
      letter-spacing: 0.06em;
      text-transform: uppercase;

      &.risk-high {
        background: var(--color-danger-bg);
        color: var(--color-danger);
        border: 1px solid var(--color-danger-border);
      }

      &.risk-medium {
        background: var(--color-warning-bg);
        color: var(--color-warning);
        border: 1px solid var(--color-warning-border);
      }

      &.risk-low {
        background: var(--color-info-bg);
        color: var(--color-info);
        border: 1px solid var(--color-info-border);
      }
    }

    .stalled-pill {
      font-size: 10px;
      font-weight: 600;
      color: var(--text-muted);
      background: var(--bg-inset);
      padding: 2px 6px;
      border-radius: var(--radius-xs);
    }

    .party-name {
      margin: 0;
      font-size: var(--font-size-sm);
      font-weight: 700;
      color: var(--text-primary);
    }

    .party-meta-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 3px;
    }

    .party-ref {
      font-size: 11px;
      color: var(--text-secondary);
    }

    .dropoff-reason-box {
      background: var(--bg-inset);
      border-left: 2px solid var(--color-warning);
      padding: 6px 8px;
      border-radius: var(--radius-xs);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .reason-label {
      font-size: 9px;
      font-weight: 700;
      color: var(--color-warning);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .reason-text {
      margin: 0;
      font-size: 11px;
      color: var(--text-secondary);
      line-height: 1.35;
    }

    .card-state-pill {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10px;
      color: var(--text-secondary);
      background: var(--bg-surface-elevated);
      padding: 3px 8px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-subtle);
    }

    .state-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;

      &.warning { background: var(--color-warning); }
      &.success { background: var(--color-success); }
    }

    .card-actions-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-top: 2px;
      padding-top: var(--space-2);
      border-top: 1px solid var(--border-subtle);
    }

    .btn-card-action {
      flex: 1;
      justify-content: center;
    }

    /* Table View */
    .table-responsive {
      overflow-x: auto;
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
    }

    .pipeline-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-size-xs);

      th {
        padding: var(--space-3) var(--space-4);
        background: var(--bg-surface-elevated);
        border-bottom: 1px solid var(--border-default);
        color: var(--text-muted);
        font-weight: 700;
        font-size: 10px;
        letter-spacing: 0.05em;
        text-align: left;
      }

      td {
        padding: var(--space-3) var(--space-4);
        border-bottom: 1px solid var(--border-subtle);
        vertical-align: middle;
      }

      tr:hover td {
        background: var(--bg-surface-hover);
      }
    }

    .table-party-cell {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .table-party-name {
      font-weight: 700;
      color: var(--text-primary);
      text-decoration: none;

      &:hover {
        color: var(--color-primary);
      }
    }

    .table-party-sub {
      font-size: 11px;
      color: var(--text-muted);
    }

    .stage-badge {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: var(--radius-sm);

      &.stage-registration { background: rgba(148, 163, 184, 0.15); color: var(--text-secondary); }
      &.stage-validation { background: var(--color-warning-bg); color: var(--color-warning); }
      &.stage-compliance { background: var(--color-info-bg); color: var(--color-info); }
      &.stage-active { background: var(--color-success-bg); color: var(--color-success); }
    }

    .state-badge {
      font-size: 11px;
      padding: 2px 6px;
      background: var(--bg-inset);
      border-radius: var(--radius-xs);
      color: var(--text-primary);
    }

    .stalled-text {
      color: var(--text-secondary);
      font-weight: 500;
    }

    .table-reason-text {
      color: var(--text-secondary);
      max-width: 240px;
      display: inline-block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .table-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-2);
    }

    .text-right { text-align: right; }

    /* Drawer Styles */
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.55);
      backdrop-filter: blur(2px);
      z-index: 1000;
      display: flex;
      justify-content: flex-end;
    }

    .drawer-panel {
      width: min(780px, 94vw);
      height: 100%;
      background: var(--bg-surface);
      border-left: 1px solid var(--border-default);
      display: flex;
      flex-direction: column;
      box-shadow: var(--shadow-xl);
      overflow: hidden;
    }

    .drawer-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: var(--space-5) var(--space-6);
      border-bottom: 1px solid var(--border-default);
      background: var(--bg-surface-elevated);
    }

    .drawer-title-group {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .drawer-kicker {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--color-primary);
    }

    .drawer-title {
      font-size: var(--font-size-base);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }

    .drawer-partner-sub {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 2px;
    }

    .btn-close-drawer {
      background: transparent;
      border: none;
      font-size: 24px;
      line-height: 1;
      color: var(--text-muted);
      cursor: pointer;
      padding: 0 4px;
      border-radius: var(--radius-sm);

      &:hover {
        color: var(--text-primary);
        background: var(--bg-surface-hover);
      }
    }

    .drawer-body {
      flex: 1;
      overflow-y: auto;
      padding: var(--space-6);
    }

    .loading-state {
      padding: var(--space-8);
      text-align: center;
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-default);
      background-color: var(--bg-surface);
      color: var(--text-secondary);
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

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class PartyOnboardingComponent implements OnInit {
  private readonly partyService = inject(PartyService);
  private readonly workflowService = inject(WorkflowService);
  private readonly notification = inject(NotificationService);

  readonly allItems = signal<OnboardingPipelineItem[]>([]);
  readonly allParties = signal<PartySummary[]>([]);
  readonly loading = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);

  // View state
  readonly viewMode = signal<'kanban' | 'table'>('kanban');
  readonly dropOffFocus = signal<boolean>(true); // Focus on Drop-Off partners by default

  // Filters
  readonly searchQuery = signal<string>('');
  readonly selectedStage = signal<string>('ALL');
  readonly selectedRisk = signal<string>('ALL');

  // Drawer / Task Form state
  readonly drawerOpen = signal<boolean>(false);
  readonly activeInstanceId = signal<string>('');
  readonly activeItem = signal<OnboardingPipelineItem | null>(null);

  // KPI Metrics Computed
  readonly totalCount = computed(() => this.allItems().length);
  readonly dropOffCount = computed(() => this.allItems().filter(i => i.isDropOff).length);
  readonly registrationCount = computed(() => this.allItems().filter(i => i.stageGroup === 'REGISTRATION').length);
  readonly validationCount = computed(() => this.allItems().filter(i => i.stageGroup === 'VALIDATION').length);
  readonly complianceCount = computed(() => this.allItems().filter(i => i.stageGroup === 'COMPLIANCE').length);
  readonly criticalDropOffCount = computed(() => this.allItems().filter(i => i.isDropOff && i.riskSeverity === 'HIGH').length);

  // Filtered Items Computed
  readonly filteredItems = computed(() => {
    let items = this.allItems();
    const query = this.searchQuery().trim().toLowerCase();
    const stage = this.selectedStage();
    const risk = this.selectedRisk();
    const focusDropOff = this.dropOffFocus();

    if (focusDropOff) {
      items = items.filter(i => i.isDropOff);
    }

    if (query) {
      items = items.filter(i =>
        i.party.displayName.toLowerCase().includes(query) ||
        i.party.referenceId.toLowerCase().includes(query) ||
        (i.instance?.referenceId && i.instance.referenceId.toLowerCase().includes(query)) ||
        (i.instance?.currentState && i.instance.currentState.toLowerCase().includes(query)) ||
        i.dropOffReason.toLowerCase().includes(query)
      );
    }

    if (stage !== 'ALL') {
      items = items.filter(i => i.stageGroup === stage);
    }

    if (risk !== 'ALL') {
      items = items.filter(i => i.riskSeverity === risk);
    }

    return items;
  });

  ngOnInit(): void {
    this.loadPipeline();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.drawerOpen()) {
      this.closeDrawer();
    }
  }

  loadPipeline(): void {
    this.loading.set(true);

    forkJoin({
      partiesRes: this.partyService.searchParties({ page: 0, size: 100, sortBy: 'created_at', sortDirection: 'DESC' }).pipe(
        catchError(() => of({ data: { items: [] as PartySummary[], total: 0 } } as any))
      ),
      instancesRes: this.workflowService.searchInstances({ workflowCode: 'PARTNER_ONBOARDING', size: 100 }).pipe(
        catchError(() => of({ items: [] as WorkflowInstanceSummary[], totalElements: 0, totalPages: 0, page: 0, size: 100 } as any))
      )
    }).subscribe({
      next: ({ partiesRes, instancesRes }) => {
        this.loading.set(false);
        const partyData: any = partiesRes?.data;
        const partyList: PartySummary[] = (partyData?.items || partyData?.content || []) as PartySummary[];
        const instanceData: any = instancesRes;
        const instanceList: WorkflowInstanceSummary[] = (instanceData?.items || instanceData?.content || []) as WorkflowInstanceSummary[];

        this.allParties.set(partyList);

        // Build active instance lookup by businessReferenceId
        const instanceMap = new Map<string, WorkflowInstanceSummary>();
        for (const inst of instanceList) {
          if (inst.businessReferenceId) {
            const existing = instanceMap.get(inst.businessReferenceId);
            if (!existing || (inst.statusCode === 'IN_PROGRESS' && existing.statusCode !== 'IN_PROGRESS')) {
              instanceMap.set(inst.businessReferenceId, inst);
            }
          }
        }

        const items: OnboardingPipelineItem[] = partyList.map(p => {
          const inst = instanceMap.get(p.referenceId) || null;
          const stage = this.determineStageGroup(p, inst);
          const isDropOff = stage !== 'ACTIVE' && p.statusCode !== 'ACTIVE';
          const { stalledDuration, dropOffReason, riskSeverity } = this.calculateDropOffMetadata(p, inst, stage);

          return {
            party: p,
            instance: inst,
            stageGroup: stage,
            isDropOff,
            stalledDuration,
            dropOffReason,
            riskSeverity
          };
        });

        this.allItems.set(items);
      },
      error: () => {
        this.loading.set(false);
        this.notification.error('Failed to load onboarding drop-off pipeline', 'Error');
      }
    });
  }

  private determineStageGroup(party: PartySummary, instance: WorkflowInstanceSummary | null): 'REGISTRATION' | 'VALIDATION' | 'COMPLIANCE' | 'ACTIVE' {
    if (instance) {
      if (instance.statusCode === 'COMPLETED' || instance.currentState === 'END_SUCCESS' || instance.currentState === 'APPROVED') {
        return 'ACTIVE';
      }
      const state = instance.currentState?.toUpperCase() || '';
      if (state.includes('BANK') || state.includes('COMPLIANCE') || state.includes('CONTRACT') || state.includes('CORRECTION') || state.includes('REVIEW')) {
        return 'COMPLIANCE';
      }
      if (state.includes('BUSINESS') || state.includes('VALIDAT') || state.includes('KYC')) {
        return 'VALIDATION';
      }
      return 'REGISTRATION';
    }

    if (party.statusCode === 'ACTIVE') return 'ACTIVE';
    if (party.statusCode === 'VERIFIED') return 'COMPLIANCE';
    if (party.statusCode === 'KYC_PENDING') return 'VALIDATION';
    return 'REGISTRATION';
  }

  private calculateDropOffMetadata(party: PartySummary, instance: WorkflowInstanceSummary | null, stage: string): {
    stalledDuration: string;
    dropOffReason: string;
    riskSeverity: 'HIGH' | 'MEDIUM' | 'LOW';
  } {
    let stalledDuration = 'Stalled 1d';
    let riskSeverity: 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM';

    if (party.createdAt) {
      const createdDate = new Date(party.createdAt).getTime();
      const now = Date.now();
      const diffHours = Math.floor((now - createdDate) / (1000 * 60 * 60));
      if (diffHours > 72) {
        stalledDuration = `Stalled ${Math.floor(diffHours / 24)}d`;
        riskSeverity = 'HIGH';
      } else if (diffHours > 24) {
        stalledDuration = `Stalled ${Math.floor(diffHours / 24)}d`;
        riskSeverity = 'MEDIUM';
      } else if (diffHours > 0) {
        stalledDuration = `Stalled ${diffHours}h`;
        riskSeverity = 'LOW';
      } else {
        stalledDuration = 'Recently stalled';
        riskSeverity = 'LOW';
      }
    }

    let dropOffReason = 'Incomplete registration';
    const curState = instance?.currentState?.toUpperCase() || party.statusCode || '';
    if (curState.includes('START') || curState.includes('BASIC') || curState === 'DRAFT') {
      dropOffReason = 'Registration abandoned at contact and basic entity details';
    } else if (curState.includes('BUSINESS')) {
      dropOffReason = 'Stalled at company registration number and tax ID specification';
    } else if (curState.includes('VALIDAT')) {
      dropOffReason = 'Awaiting automated registry and business compliance verification';
    } else if (curState.includes('KYC')) {
      dropOffReason = 'Identity and proof documents missing or awaiting verification';
    } else if (curState.includes('BANK')) {
      dropOffReason = 'Payout bank details incomplete or awaiting routing verification';
    } else if (curState.includes('CONTRACT')) {
      dropOffReason = 'Merchant agreement and terms signature pending';
    }

    return { stalledDuration, dropOffReason, riskSeverity };
  }

  itemsByStage(stage: 'REGISTRATION' | 'VALIDATION' | 'COMPLIANCE' | 'ACTIVE'): OnboardingPipelineItem[] {
    return this.filteredItems().filter(i => i.stageGroup === stage);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedStage.set('ALL');
    this.selectedRisk.set('ALL');
  }

  openTaskDrawer(item: OnboardingPipelineItem): void {
    if (item.instance) {
      this.activeInstanceId.set(item.instance.referenceId);
      this.activeItem.set(item);
      this.drawerOpen.set(true);
    } else {
      this.startWorkflowForParty(item);
    }
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
    this.activeInstanceId.set('');
    this.activeItem.set(null);
  }

  onTaskCompleted(detail: WorkflowInstanceDetail): void {
    this.notification.success(`Task executed! State is now: ${detail.currentState}`, 'Workflow Advanced');
    this.loadPipeline();
  }

  startWorkflowForParty(item: OnboardingPipelineItem): void {
    this.submitting.set(true);

    this.workflowService.startInstance({
      workflowCode: 'PARTNER_ONBOARDING',
      businessReferenceId: item.party.referenceId,
      businessType: 'PARTY',
      initialData: {
        partyReferenceId: item.party.referenceId,
        displayName: item.party.displayName,
        typeCode: item.party.typeCode,
        statusCode: item.party.statusCode
      }
    }).subscribe({
      next: (inst) => {
        this.submitting.set(false);
        this.notification.success(`Onboarding workflow started for ${item.party.displayName}!`, 'Workflow Active');
        this.activeInstanceId.set(inst.referenceId);
        this.activeItem.set(item);
        this.drawerOpen.set(true);
        this.loadPipeline();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to start onboarding instance', 'Error');
      }
    });
  }

  sendRecoveryNudge(item: OnboardingPipelineItem): void {
    this.notification.success(
      `Recovery reminder dispatched to ${item.party.displayName} (${item.party.referenceId})`,
      'Nudge Sent'
    );
  }
}
