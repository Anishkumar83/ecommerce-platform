import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin, catchError, of } from 'rxjs';
import { PartyService } from '../../../core/services/party.service';
import { PartyStats, PartySummary } from '../../../core/models/party.models';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-party-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, StatusBadgeComponent],
  template: `
    <div class="party-dashboard animate-fade-in">
      <!-- Orbital Loading Spinner Overlay during refresh/sync -->
      @if (refreshing()) {
        <div class="sync-overlay animate-fade-in">
          <div class="sync-modal-card animate-slide-up">
            <div class="orbital-loader">
              <div class="orbital-ring ring-1"></div>
              <div class="orbital-ring ring-2"></div>
              <div class="orbital-core"></div>
            </div>
            <div class="sync-modal-texts">
              <h3 class="sync-modal-title">Synchronizing Party Telemetry</h3>
              <p class="sync-modal-desc">Querying PostgreSQL party store, business roles, and multi-entity relationships...</p>
            </div>
            <div class="sync-modal-pill">
              <span class="live-dot"></span>
              PORT 8082 &bull; PARTY CONTROL PLANE
            </div>
          </div>
        </div>
      }

      <!-- Executive Header Bar -->
      <header class="admin-header-bar surface-card">
        <div class="admin-header-left">
          <div class="header-pretitle-row">
            <span class="admin-badge">PARTICIPANT CONTROL PLANE</span>
            <span class="env-badge">PRODUCTION</span>
            <span class="service-health-indicator">
              <span class="pulse-dot"></span>
              Party Service Live (Port 8082)
            </span>
          </div>

          <div class="title-row">
            <div class="admin-avatar-ring">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="header-icon-svg">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>
            <div>
              <h1 class="admin-page-title">Parties & Ecosystem Governance</h1>
              <p class="admin-page-subtitle">
                Centralized registry for Persons, Entities, Multi-Role Delegations, User Associations, and Onboarding Lifecycles.
              </p>
            </div>
          </div>
        </div>

        <div class="admin-header-right">
          <button
            type="button"
            class="btn btn-secondary btn-sm refresh-btn"
            (click)="loadTelemetry()"
            [disabled]="refreshing()"
            title="Reload telemetry and party state"
          >
            <svg class="btn-svg" [class.is-spinning]="refreshing()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
            </svg>
            <span>Refresh</span>
          </button>

          <a routerLink="/party/onboarding" class="btn btn-secondary btn-sm">
            <svg class="btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
            <span>Drop-Off Pipeline</span>
          </a>

          <a routerLink="/party/people/create" class="btn btn-primary btn-sm">
            <svg class="btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            <span>Register Party (Workflow)</span>
          </a>
        </div>
      </header>

      <!-- KPI Stat Cards Grid -->
      <section class="kpi-grid">
        <!-- 1. Total Parties -->
        <div class="kpi-card surface-card">
          <div class="kpi-header">
            <span class="kpi-label">TOTAL PARTIES</span>
            <div class="kpi-icon-box bg-primary-soft">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
              </svg>
            </div>
          </div>
          <div class="kpi-metric">{{ stats()?.totalParties ?? 0 }}</div>
          <div class="kpi-footer">
            <span class="kpi-subtext">
              <strong class="text-success">{{ stats()?.totalActive ?? 0 }}</strong> Active participants
            </span>
          </div>
        </div>

        <!-- 2. Persons vs Entities -->
        <div class="kpi-card surface-card">
          <div class="kpi-header">
            <span class="kpi-label">PERSONS / ENTITIES</span>
            <div class="kpi-icon-box bg-info-soft">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
              </svg>
            </div>
          </div>
          <div class="kpi-metric">
            {{ stats()?.totalPersons ?? 0 }} <span class="kpi-divider">/</span> {{ stats()?.totalEntities ?? 0 }}
          </div>
          <div class="kpi-footer">
            <span class="kpi-subtext">
              Individuals vs Enterprise organizations
            </span>
          </div>
        </div>

        <!-- 3. Pending KYC Reviews -->
        <div class="kpi-card surface-card">
          <div class="kpi-header">
            <span class="kpi-label">KYC REVIEWS PENDING</span>
            <div class="kpi-icon-box bg-warning-soft">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
          </div>
          <div class="kpi-metric text-warning">{{ stats()?.pendingKyc ?? 0 }}</div>
          <div class="kpi-footer">
            <span class="kpi-subtext">
              <strong class="text-warning">{{ stats()?.draftParties ?? 0 }}</strong> in draft state
            </span>
          </div>
        </div>

        <!-- 4. Active Roles Count -->
        <div class="kpi-card surface-card">
          <div class="kpi-header">
            <span class="kpi-label">BUSINESS ROLES</span>
            <div class="kpi-icon-box bg-purple-soft">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            </div>
          </div>
          <div class="kpi-metric">{{ getTotalRolesCount() }}</div>
          <div class="kpi-footer">
            <span class="kpi-subtext">Assigned across Customers, Sellers, Partners</span>
          </div>
        </div>
      </section>

      <!-- Charts & Visual Analytics Section -->
      <section class="analytics-grid">
        <!-- Role Distribution Bar / Progress Chart -->
        <div class="chart-card surface-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Role Distribution</h2>
              <p class="card-desc">Active business roles bound to registered participants</p>
            </div>
            <span class="badge-pill">MULTI-ROLE</span>
          </div>

          <div class="role-bars-list">
            @for (role of roleBreakdown(); track role.name) {
              <div class="role-bar-item">
                <div class="role-bar-header">
                  <span class="role-name">{{ role.name }}</span>
                  <span class="role-count">{{ role.count }} ({{ role.pct }}%)</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" [style.width.%]="role.pct" [ngClass]="role.barClass"></div>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Onboarding Pipeline Flow Funnel -->
        <div class="chart-card surface-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Lifecycle & Status Funnel</h2>
              <p class="card-desc">Current participant distribution through workflow steps</p>
            </div>
            <a routerLink="/party/onboarding" class="text-link">View Drop-Off Pipeline &rarr;</a>
          </div>

          <div class="funnel-container">
            <div class="funnel-step">
              <div class="funnel-badge bg-draft">1</div>
              <div class="funnel-info">
                <span class="funnel-title">DRAFT</span>
                <span class="funnel-val">{{ stats()?.draftParties ?? 0 }} Parties</span>
              </div>
            </div>
            <div class="funnel-arrow">&rarr;</div>

            <div class="funnel-step">
              <div class="funnel-badge bg-warning">2</div>
              <div class="funnel-info">
                <span class="funnel-title">KYC PENDING</span>
                <span class="funnel-val">{{ stats()?.pendingKyc ?? 0 }} Parties</span>
              </div>
            </div>
            <div class="funnel-arrow">&rarr;</div>

            <div class="funnel-step">
              <div class="funnel-badge bg-verified">3</div>
              <div class="funnel-info">
                <span class="funnel-title">VERIFIED</span>
                <span class="funnel-val">{{ getStatusCount('VERIFIED') }} Parties</span>
              </div>
            </div>
            <div class="funnel-arrow">&rarr;</div>

            <div class="funnel-step">
              <div class="funnel-badge bg-active">4</div>
              <div class="funnel-info">
                <span class="funnel-title">ACTIVE</span>
                <span class="funnel-val">{{ stats()?.totalActive ?? 0 }} Parties</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Recent Parties Table & Quick Actions -->
      <section class="bottom-grid">
        <!-- Recent Parties Table -->
        <div class="recent-parties-card surface-card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Recently Registered Parties</h2>
              <p class="card-desc">Latest persons and legal entities registered in the system</p>
            </div>
            <a routerLink="/party/people" class="btn btn-secondary btn-sm">View All Parties</a>
          </div>

          @if (recentParties().length === 0) {
            <div class="empty-inline-state">
              <p>No parties registered yet or awaiting initial sync.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="recent-table">
                <thead>
                  <tr>
                    <th>REFERENCE ID</th>
                    <th>NAME / LEGAL NAME</th>
                    <th>TYPE</th>
                    <th>ROLES</th>
                    <th>KYC</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  @for (party of recentParties(); track party.referenceId) {
                    <tr>
                      <td class="font-mono text-primary font-weight-medium">
                        <a [routerLink]="['/party/people', party.referenceId]" class="ref-link">
                          {{ party.referenceId }}
                        </a>
                      </td>
                      <td>
                        <div class="party-name-col">
                          <span class="party-display-name">{{ party.displayName }}</span>
                          @if (party.legalName) {
                            <span class="party-legal-name">{{ party.legalName }}</span>
                          }
                        </div>
                      </td>
                      <td>
                        <app-status-badge [status]="party.typeCode"></app-status-badge>
                      </td>
                      <td>
                        <div class="roles-chips">
                          @for (r of party.roleCodes; track r) {
                            <app-status-badge [status]="r"></app-status-badge>
                          }
                          @if (!party.roleCodes || party.roleCodes.length === 0) {
                            <span class="text-muted text-xs">None</span>
                          }
                        </div>
                      </td>
                      <td>
                        <app-status-badge [status]="party.kycStatus"></app-status-badge>
                      </td>
                      <td>
                        <app-status-badge [status]="party.statusCode"></app-status-badge>
                      </td>
                      <td>
                        <a [routerLink]="['/parties', party.referenceId]" class="btn btn-secondary btn-xs">
                          Details
                        </a>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Quick Actions & Links Panel -->
        <div class="quick-actions-panel surface-card">
          <h2 class="card-title">Ecosystem Navigation</h2>
          <p class="card-desc">Fast shortcuts to core party modules</p>

          <div class="action-items-list">
            <a routerLink="/parties/create" class="action-tile">
              <div class="tile-icon bg-primary-soft">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <line x1="19" y1="8" x2="19" y2="14"/>
                  <line x1="22" y1="11" x2="16" y2="11"/>
                </svg>
              </div>
              <div class="tile-meta">
                <span class="tile-name">Register Party (8-Step Wizard)</span>
                <span class="tile-desc">Provision Person or Legal Entity with roles, address & user bindings</span>
              </div>
            </a>

            <a routerLink="/parties/relationships" class="action-tile">
              <div class="tile-icon bg-info-soft">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="18" cy="5" r="3"/>
                  <circle cx="6" cy="12" r="3"/>
                  <circle cx="18" cy="19" r="3"/>
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                </svg>
              </div>
              <div class="tile-meta">
                <span class="tile-name">Relationship Explorer</span>
                <span class="tile-desc">Explore parent-subsidiary, partner & agency graph links</span>
              </div>
            </a>

            <a routerLink="/parties/onboarding" class="action-tile">
              <div class="tile-icon bg-warning-soft">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                </svg>
              </div>
              <div class="tile-meta">
                <span class="tile-name">KYC & Onboarding Pipeline</span>
                <span class="tile-desc">Advance participant approval workflows from draft to activation</span>
              </div>
            </a>

            <a routerLink="/parties" class="action-tile">
              <div class="tile-icon bg-purple-soft">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="3" width="7" height="7"/>
                  <rect x="14" y="3" width="7" height="7"/>
                  <rect x="14" y="14" width="7" height="7"/>
                  <rect x="3" y="14" width="7" height="7"/>
                </svg>
              </div>
              <div class="tile-meta">
                <span class="tile-name">Directory & Search</span>
                <span class="tile-desc">Multi-filtered search with pagination and batch operations</span>
              </div>
            </a>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .party-dashboard {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      max-width: 1600px;
      margin: 0 auto;
    }

    /* Orbital Loader Sync Overlay */
    .sync-overlay {
      position: fixed;
      inset: 0;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .sync-modal-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      padding: var(--space-8);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      max-width: 440px;
      box-shadow: var(--shadow-xl);
    }

    .orbital-loader {
      position: relative;
      width: 64px;
      height: 64px;
      margin-bottom: var(--space-4);
    }

    .orbital-ring {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      border: 2px solid transparent;
      animation: spin 1.5s linear infinite;

      &.ring-1 {
        border-top-color: var(--color-primary);
        border-right-color: var(--color-primary);
      }

      &.ring-2 {
        inset: 6px;
        border-bottom-color: var(--color-accent);
        border-left-color: var(--color-accent);
        animation-duration: 2s;
        animation-direction: reverse;
      }
    }

    .orbital-core {
      position: absolute;
      inset: 18px;
      background: var(--color-primary);
      border-radius: 50%;
      box-shadow: 0 0 16px var(--color-primary);
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .sync-modal-title {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin-bottom: var(--space-2);
    }

    .sync-modal-desc {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      margin-bottom: var(--space-4);
    }

    .sync-modal-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.3);
      padding: 4px 12px;
      border-radius: var(--radius-full);
      font-size: var(--font-size-xs);
      color: var(--color-primary-light, #818cf8);
      font-weight: var(--font-weight-medium);
    }

    .live-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 8px #10b981;
    }

    /* Executive Admin Header */
    .admin-header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--space-5) var(--space-6);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .header-pretitle-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-bottom: var(--space-2);
      flex-wrap: wrap;
    }

    .admin-badge {
      background: var(--color-primary-light);
      color: var(--color-primary);
      border: 1px solid var(--color-primary-border);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
    }

    .env-badge {
      background: rgba(16, 185, 129, 0.12);
      color: #10b981;
      border: 1px solid rgba(16, 185, 129, 0.3);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
    }

    .service-health-indicator {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
    }

    .pulse-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #10b981;
      animation: pulseDot 2s infinite;
    }

    @keyframes pulseDot {
      0% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.85); }
      100% { opacity: 1; transform: scale(1); }
    }

    .title-row {
      display: flex;
      align-items: center;
      gap: var(--space-4);
    }

    .admin-avatar-ring {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: var(--color-primary-light);
      border: 1px solid var(--color-primary-border);
      color: var(--color-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      .header-icon-svg {
        width: 24px;
        height: 24px;
      }
    }

    .admin-page-title {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0;
      line-height: 1.2;
    }

    .admin-page-subtitle {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      margin-top: 4px;
      margin-bottom: 0;
    }

    .admin-header-right {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .btn-svg {
      width: 15px;
      height: 15px;
      margin-right: 6px;

      &.is-spinning {
        animation: spin 1s linear infinite;
      }
    }

    /* KPI Grid */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--space-4);
    }

    .kpi-card {
      padding: var(--space-5);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      transition: transform var(--transition-fast), box-shadow var(--transition-fast);

      &:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-md);
      }
    }

    .kpi-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .kpi-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      color: var(--text-secondary);
    }

    .kpi-icon-box {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: center;

      svg {
        width: 18px;
        height: 18px;
      }

      &.bg-primary-soft {
        background: rgba(99, 102, 241, 0.12);
        color: var(--color-primary, #4f46e5);
      }
      &.bg-info-soft {
        background: rgba(6, 182, 212, 0.12);
        color: #06b6d4;
      }
      &.bg-warning-soft {
        background: rgba(245, 158, 11, 0.12);
        color: #f59e0b;
      }
      &.bg-purple-soft {
        background: rgba(168, 85, 247, 0.12);
        color: #a855f7;
      }
    }

    .kpi-metric {
      font-size: 2rem;
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      line-height: 1.1;
    }

    .kpi-divider {
      color: var(--text-muted);
      font-weight: var(--font-weight-normal);
      font-size: 1.5rem;
    }

    .kpi-footer {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
    }

    /* Analytics Grid */
    .analytics-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-4);

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    .chart-card {
      padding: var(--space-5);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }

    .card-title {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .card-desc {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 2px 0 0 0;
    }

    .badge-pill {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.05em;
      padding: 2px 8px;
      background: var(--bg-surface-elevated);
      color: var(--text-secondary);
      border-radius: var(--radius-full);
      border: 1px solid var(--border-subtle);
    }

    .role-bars-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .role-bar-header {
      display: flex;
      justify-content: space-between;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      color: var(--text-secondary);
      margin-bottom: 4px;
    }

    .progress-track {
      height: 8px;
      background: var(--bg-surface-elevated);
      border-radius: var(--radius-full);
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      border-radius: var(--radius-full);
      transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);

      &.bar-customer { background: #06b6d4; }
      &.bar-seller { background: #10b981; }
      &.bar-partner { background: #6366f1; }
      &.bar-creator { background: #a855f7; }
      &.bar-influencer { background: #ec4899; }
    }

    /* Funnel styles */
    .funnel-container {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-4) var(--space-2);
      background: var(--bg-surface-elevated);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .funnel-step {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .funnel-badge {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);

      &.bg-draft { background: rgba(148, 163, 184, 0.2); color: #94a3b8; }
      &.bg-warning { background: rgba(245, 158, 11, 0.2); color: #f59e0b; }
      &.bg-verified { background: rgba(6, 182, 212, 0.2); color: #06b6d4; }
      &.bg-active { background: rgba(16, 185, 129, 0.2); color: #10b981; }
    }

    .funnel-info {
      display: flex;
      flex-direction: column;
    }

    .funnel-title {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-secondary);
    }

    .funnel-val {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .funnel-arrow {
      color: var(--text-muted);
      font-size: var(--font-size-lg);
    }

    /* Bottom Grid */
    .bottom-grid {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: var(--space-4);

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    .recent-parties-card, .quick-actions-panel {
      padding: var(--space-5);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .table-responsive {
      overflow-x: auto;
    }

    .recent-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: var(--font-size-sm);

      th {
        padding: var(--space-3) var(--space-4);
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.05em;
        color: var(--text-secondary);
        border-bottom: 1px solid var(--border-subtle);
        background: var(--bg-surface-elevated);
      }

      td {
        padding: var(--space-3) var(--space-4);
        border-bottom: 1px solid var(--border-subtle);
        color: var(--text-primary);
        vertical-align: middle;
      }

      tbody tr:hover {
        background: var(--bg-surface-elevated);
      }
    }

    .ref-link {
      color: var(--color-primary);
      text-decoration: none;
      &:hover { text-decoration: underline; }
    }

    .party-name-col {
      display: flex;
      flex-direction: column;
    }

    .party-display-name {
      font-weight: var(--font-weight-medium);
      color: var(--text-primary);
    }

    .party-legal-name {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
    }

    .roles-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .action-items-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .action-tile {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      text-decoration: none;
      transition: all var(--transition-fast);

      &:hover {
        border-color: var(--color-primary-border);
        transform: translateX(3px);
      }
    }

    .tile-icon {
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
    }

    .tile-meta {
      display: flex;
      flex-direction: column;
    }

    .tile-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .tile-desc {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
    }

    .empty-inline-state {
      padding: var(--space-6);
      text-align: center;
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
    }

    .text-link {
      color: var(--color-primary);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      text-decoration: none;
      &:hover { text-decoration: underline; }
    }
  `]
})
export class PartyDashboardComponent implements OnInit {
  private readonly partyService = inject(PartyService);

  readonly isPlatformAdmin = computed(() => this.partyService.isPlatformAdmin());
  readonly userPartyRef = signal<string | null>(null);

  readonly stats = signal<PartyStats | null>(null);
  readonly recentParties = signal<PartySummary[]>([]);
  readonly refreshing = signal<boolean>(false);

  ngOnInit(): void {
    this.partyService.getCurrentUserPartyReferenceId().subscribe(ref => {
      this.userPartyRef.set(ref);
      this.loadTelemetry();
    });
  }

  loadTelemetry(): void {
    this.refreshing.set(true);

    const isAdm = this.isPlatformAdmin();
    const userRef = this.userPartyRef() || this.partyService.currentUserPartyRef();

    forkJoin({
      stats: this.partyService.getPartyStats().pipe(catchError(() => of({ success: true, data: this.getDefaultStats() }))),
      recent: this.partyService.searchParties({
        page: 0,
        size: 5,
        sortBy: 'created_at',
        sortDirection: 'DESC',
        linkedPartyReferenceId: !isAdm ? (userRef || undefined) : undefined
      }).pipe(
        catchError(() => of({ success: true, data: { items: [], pageNumber: 0, pageSize: 5, totalElements: 0, totalPages: 0, hasNext: false, hasPrevious: false } }))
      )
    }).subscribe({
      next: (res) => {
        if (res.stats && (res.stats as any).data) {
          this.stats.set((res.stats as any).data);
        }
        if (res.recent && (res.recent as any).data) {
          const list = (res.recent as any).data.items || (res.recent as any).data.content || [];
          this.recentParties.set(list);
        }
        setTimeout(() => this.refreshing.set(false), 300);
      },
      error: () => {
        this.refreshing.set(false);
      }
    });
  }

  getTotalRolesCount(): number {
    const s = this.stats();
    if (!s || !s.roleDistribution) return 0;
    return Object.values(s.roleDistribution).reduce((acc, val) => acc + val, 0);
  }

  getStatusCount(status: string): number {
    const s = this.stats();
    if (!s || !s.statusDistribution) return 0;
    return s.statusDistribution[status] || 0;
  }

  roleBreakdown(): { name: string; count: number; pct: number; barClass: string }[] {
    const s = this.stats();
    const roles = ['CUSTOMER', 'SELLER', 'PARTNER', 'CREATOR', 'INFLUENCER'];
    const total = this.getTotalRolesCount() || 1;

    return roles.map(r => {
      const count = s?.roleDistribution?.[r] ?? 0;
      const pct = Math.round((count / total) * 100);
      return {
        name: r,
        count,
        pct,
        barClass: `bar-${r.toLowerCase()}`
      };
    });
  }

  private getDefaultStats(): PartyStats {
    return {
      totalParties: 0,
      totalPersons: 0,
      totalEntities: 0,
      totalActive: 0,
      pendingKyc: 0,
      draftParties: 0,
      roleDistribution: { CUSTOMER: 0, SELLER: 0, PARTNER: 0, CREATOR: 0, INFLUENCER: 0 },
      statusDistribution: { DRAFT: 0, KYC_PENDING: 0, VERIFIED: 0, ACTIVE: 0, SUSPENDED: 0, TERMINATED: 0 }
    };
  }
}
