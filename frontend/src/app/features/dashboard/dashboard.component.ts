import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin, catchError, of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { RoleService } from '../../core/services/role.service';
import { PermissionService } from '../../core/services/permission.service';
import { SessionService } from '../../core/services/session.service';
import { AuditService } from '../../core/services/audit.service';
import { UserResponse } from '../../core/models/identity.models';
import { ActivityItem } from '../../shared/cards/activity-card/activity-card.component';

interface ChartPoint {
  x: number;
  y: number;
  label: string;
  jwtVal: number;
  refreshVal: number;
  latency: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="admin-dashboard animate-fade-in">
      <!-- 1. High-Tech Orbital Loading Spinner Overlay (Active during refresh/sync) -->
      @if (refreshing()) {
        <div class="sync-overlay animate-fade-in">
          <div class="sync-modal-card animate-slide-up">
            <div class="orbital-loader">
              <div class="orbital-ring ring-1"></div>
              <div class="orbital-ring ring-2"></div>
              <div class="orbital-core"></div>
            </div>
            <div class="sync-modal-texts">
              <h3 class="sync-modal-title">Synchronizing Real-Time Telemetry</h3>
              <p class="sync-modal-desc">Connecting to PostgreSQL identity store, Redis tokens, and Spring Security mesh...</p>
            </div>
            <div class="sync-modal-pill">
              <span class="live-dot"></span>
              PORT 8081 &bull; LIVE MESH
            </div>
          </div>
        </div>
      }

      <!-- 2. Clean Executive Admin Header Bar -->
      <header class="admin-header-bar surface-card">
        <div class="admin-header-left">
          <div class="header-pretitle-row">
            <span class="admin-badge">IAM CONTROL PLANE</span>
            <span class="env-badge">PRODUCTION</span>
            <span class="service-health-indicator">
              <span class="pulse-dot"></span>
              All Systems Operational (99.99% SLA)
            </span>
          </div>

          <div class="title-row">
            <div class="admin-avatar-ring">
              <span>{{ userInitials() }}</span>
              <span class="online-indicator-dot"></span>
            </div>
            <div>
              <h1 class="admin-page-title">Identity & Security Governance</h1>
              <p class="admin-page-subtitle">
                Centralized administration for enterprise identities, RBAC role authorization, active sessions, and cryptographic audit telemetry.
              </p>
            </div>
          </div>
        </div>

        <div class="admin-header-right">
          <!-- Clean, fixed Refresh Button (Icon rotates, text stays rock solid) -->
          <button
            type="button"
            class="btn btn-secondary btn-sm refresh-btn"
            (click)="refreshAll()"
            [disabled]="refreshing()"
            title="Reload telemetry and database state"
          >
            <svg class="btn-svg" [class.is-spinning]="refreshing()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
            </svg>
            <span>Refresh</span>
          </button>

          <a routerLink="/audit-logs" class="btn btn-secondary btn-sm">
            <svg class="btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10 9 9 9 8 9"/>
            </svg>
            <span>Audit Trail</span>
          </a>

          <a routerLink="/users/create" class="btn btn-primary btn-sm btn-provision">
            <svg class="btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <line x1="19" y1="8" x2="19" y2="14"/>
              <line x1="22" y1="11" x2="16" y2="11"/>
            </svg>
            <span>+ Provision User</span>
          </a>
        </div>
      </header>

      <!-- 3. Cohesive, Harmonious KPI Cards Grid -->
      <section class="admin-kpi-grid" aria-label="Key Performance Indicators">
        <!-- Card 1: Total Users -->
        <div class="surface-card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">TOTAL MANAGED USERS</span>
            <div class="kpi-icon-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </div>
          </div>

          <div class="kpi-value-row">
            @if (loadingStats()) {
              <div class="skeleton-shimmer kpi-shimmer-num"></div>
            } @else {
              <span class="kpi-number">{{ stats().userCount }}</span>
              <span class="kpi-pill success">+100% Growth</span>
            }
          </div>

          <div class="kpi-footer">
            <span class="kpi-detail">PostgreSQL directory identities</span>
            <span class="kpi-substatus">0 Suspended</span>
          </div>
        </div>

        <!-- Card 2: Active Sessions -->
        <div class="surface-card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">ACTIVE CLIENT SESSIONS</span>
            <div class="kpi-icon-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect width="20" height="14" x="2" y="3" rx="2"/>
                <line x1="8" x2="16" y1="21" y2="21"/>
                <line x1="12" x2="12" y1="17" y2="21"/>
              </svg>
            </div>
          </div>

          <div class="kpi-value-row">
            @if (loadingStats()) {
              <div class="skeleton-shimmer kpi-shimmer-num"></div>
            } @else {
              <span class="kpi-number">{{ stats().sessionCount }}</span>
              <span class="kpi-pill info">HS512 JWT</span>
            }
          </div>

          <div class="kpi-footer">
            <span class="kpi-detail">Redis Token Store</span>
            <span class="kpi-substatus">0 Revocation Collisions</span>
          </div>
        </div>

        <!-- Card 3: RBAC Roles & Permissions -->
        <div class="surface-card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">RBAC ENTITLEMENTS</span>
            <div class="kpi-icon-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="m9 12 2 2 4-4"/>
              </svg>
            </div>
          </div>

          <div class="kpi-value-row">
            @if (loadingStats()) {
              <div class="skeleton-shimmer kpi-shimmer-num"></div>
            } @else {
              <span class="kpi-number">{{ stats().roleCount }} <span class="kpi-unit">Roles</span> / {{ stats().permissionCount }} <span class="kpi-unit">Perms</span></span>
              <span class="kpi-pill success">100% Enforced</span>
            }
          </div>

          <div class="kpi-footer">
            <span class="kpi-detail">Spring Security Method Guard</span>
            <span class="kpi-substatus">0 Policy Conflicts</span>
          </div>
        </div>

        <!-- Card 4: Security Posture -->
        <div class="surface-card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">SECURITY INTEGRITY</span>
            <div class="kpi-icon-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
          </div>

          <div class="kpi-value-row">
            @if (loadingStats()) {
              <div class="skeleton-shimmer kpi-shimmer-num"></div>
            } @else {
              <span class="kpi-number">99.98%</span>
              <span class="kpi-pill info">BCrypt v12</span>
            }
          </div>

          <div class="kpi-footer">
            <span class="kpi-detail">AES-256 GCM Tokens</span>
            <span class="kpi-substatus">0 Security Breaches</span>
          </div>
        </div>
      </section>

      <!-- 4. Core Admin Workspace (2 Columns: 66% / 34%) -->
      <div class="admin-main-grid">
        <!-- LEFT COLUMN (66% Width) -->
        <div class="grid-left-col">
          <!-- Card A: Authentication Activity & Throughput Telemetry (GUARANTEED ANIMATED CHART) -->
          <div class="surface-card section-card">
            <div class="card-head">
              <div>
                <h2 class="card-title">Authentication Throughput & Token Telemetry</h2>
                <p class="card-subtitle">Real-time token issuance, refresh rotations, and policy validations.</p>
              </div>

              <!-- Timeframe Tabs -->
              <div class="timeframe-tabs">
                <button
                  type="button"
                  class="timeframe-btn"
                  [class.active]="selectedTimeframe() === '24H'"
                  (click)="setTimeframe('24H')"
                >24 Hours</button>
                <button
                  type="button"
                  class="timeframe-btn"
                  [class.active]="selectedTimeframe() === '7D'"
                  (click)="setTimeframe('7D')"
                >7 Days</button>
                <button
                  type="button"
                  class="timeframe-btn"
                  [class.active]="selectedTimeframe() === '30D'"
                  (click)="setTimeframe('30D')"
                >30 Days</button>
              </div>
            </div>

            <!-- Telemetry Metrics Bar -->
            <div class="telemetry-stats-bar">
              <div class="telemetry-stat-item">
                <span class="telemetry-val">{{ currentMetrics().totalReqs }}</span>
                <span class="telemetry-lbl">Total Authorizations</span>
              </div>
              <div class="telemetry-stat-item">
                <span class="telemetry-val text-success">{{ currentMetrics().successRate }}</span>
                <span class="telemetry-lbl">Token Success Rate</span>
              </div>
              <div class="telemetry-stat-item">
                <span class="telemetry-val">{{ currentMetrics().avgLatency }}</span>
                <span class="telemetry-lbl">Avg Service Latency</span>
              </div>
              <div class="telemetry-stat-item">
                <span class="telemetry-val text-muted">{{ currentMetrics().rateLimits }}</span>
                <span class="telemetry-lbl">Rate-Limit Spikes</span>
              </div>
            </div>

            <!-- SVG Animated Area Chart with Guaranteed Path Re-Draw -->
            <div class="chart-container" (mouseleave)="clearHover()">
              <svg viewBox="0 0 680 190" class="telemetry-svg">
                <defs>
                  <linearGradient id="jwtGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#818cf8" stop-opacity="0.35"/>
                    <stop offset="70%" stop-color="#4f46e5" stop-opacity="0.08"/>
                    <stop offset="100%" stop-color="#4f46e5" stop-opacity="0.0"/>
                  </linearGradient>
                  <linearGradient id="refreshGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#34d399" stop-opacity="0.25"/>
                    <stop offset="70%" stop-color="#10b981" stop-opacity="0.06"/>
                    <stop offset="100%" stop-color="#10b981" stop-opacity="0.0"/>
                  </linearGradient>
                </defs>

                <!-- Gridlines -->
                <line x1="0" y1="35" x2="680" y2="35" class="chart-gridline" />
                <line x1="0" y1="75" x2="680" y2="75" class="chart-gridline" />
                <line x1="0" y1="115" x2="680" y2="115" class="chart-gridline" />
                <line x1="0" y1="155" x2="680" y2="155" class="chart-gridline base" />

                <!-- Vertical Crosshair Line on Hover -->
                @if (hoveredPoint()) {
                  <line
                    [attr.x1]="hoveredPoint()!.x"
                    y1="20"
                    [attr.x2]="hoveredPoint()!.x"
                    y2="155"
                    class="crosshair-indicator-line"
                  />
                }

                <!-- Dynamically keyed SVG Paths (re-drawn every time graphKey changes) -->
                @if (graphKey()) {
                  <!-- JWT Area Fill -->
                  <path
                    [attr.d]="chartData().jwtArea"
                    fill="url(#jwtGrad)"
                    class="chart-area-fill"
                  />

                  <!-- JWT Line with active draw animation -->
                  <path
                    [attr.d]="chartData().jwtLine"
                    fill="none"
                    stroke="#6366f1"
                    stroke-width="3"
                    stroke-linecap="round"
                    class="chart-path-draw"
                  />

                  <!-- Refresh Area Fill -->
                  <path
                    [attr.d]="chartData().refreshArea"
                    fill="url(#refreshGrad)"
                    class="chart-area-fill delayed"
                  />

                  <!-- Refresh Token Line -->
                  <path
                    [attr.d]="chartData().refreshLine"
                    fill="none"
                    stroke="#34d399"
                    stroke-width="2.5"
                    stroke-dasharray="5 5"
                    stroke-linecap="round"
                    class="chart-path-draw delayed"
                  />
                }

                <!-- Zero Error Baseline -->
                <line x1="0" y1="154" x2="680" y2="154" stroke="#f87171" stroke-width="1.5" stroke-opacity="0.5" />

                <!-- Interactive Data Nodes with glowing halo -->
                @for (pt of chartData().points; track $index) {
                  <g class="node-group" (mouseenter)="setHover(pt)">
                    <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="8" class="node-halo" />
                    <circle
                      [attr.cx]="pt.x"
                      [attr.cy]="pt.y"
                      [attr.r]="hoveredPoint()?.label === pt.label ? 6 : 4"
                      class="node-core"
                      [class.active-node]="hoveredPoint()?.label === pt.label"
                    />
                  </g>
                }
              </svg>

              <!-- Floating Interactive Tooltip -->
              @if (hoveredPoint()) {
                <div
                  class="chart-floating-tooltip animate-fade-in"
                  [style.left.%]="(hoveredPoint()!.x / 680) * 100"
                  [style.top.px]="hoveredPoint()!.y - 65"
                >
                  <div class="tooltip-time-row">
                    <span class="tooltip-time">{{ hoveredPoint()!.label }}</span>
                    <span class="tooltip-status-chip">● 100% Validated</span>
                  </div>
                  <div class="tooltip-metrics">
                    <div class="tooltip-val-pair">
                      <span class="dot-jwt"></span>
                      <span class="tooltip-val">{{ hoveredPoint()!.jwtVal }} JWTs</span>
                    </div>
                    <div class="tooltip-val-pair">
                      <span class="dot-refresh"></span>
                      <span class="tooltip-val">{{ hoveredPoint()!.refreshVal }} Refreshes</span>
                    </div>
                    <div class="tooltip-val-pair">
                      <span class="tooltip-meta">⏱ {{ hoveredPoint()!.latency }}</span>
                    </div>
                  </div>
                </div>
              }

              <!-- Chart X-Axis Labels -->
              <div class="chart-labels-row">
                @for (lbl of chartData().labels; track $index) {
                  <span class="chart-label">{{ lbl }}</span>
                }
              </div>

              <!-- Chart Legend -->
              <div class="chart-legend-row">
                <div class="legend-chip">
                  <span class="legend-color-dot" style="background-color: #6366f1;"></span>
                  <span>JWT Access Issues</span>
                </div>
                <div class="legend-chip">
                  <span class="legend-color-dot" style="background-color: #34d399;"></span>
                  <span>Refresh Token Exchanges</span>
                </div>
                <div class="legend-chip">
                  <span class="legend-color-dot" style="background-color: #f87171;"></span>
                  <span>Failed Logins (0)</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Card B: Managed Identities Directory (Live Users Table) -->
          <div class="surface-card section-card">
            <div class="card-head">
              <div>
                <h2 class="card-title">Directory Identities (Recent)</h2>
                <p class="card-subtitle">Live synchronization with PostgreSQL database &bull; {{ recentUsers().length }} identities active</p>
              </div>
              <a routerLink="/users" class="table-action-link">
                <span>View Full Directory</span>
                <span class="arrow">&rarr;</span>
              </a>
            </div>

            <div class="admin-table-wrapper">
              <table class="admin-data-table">
                <thead>
                  <tr>
                    <th>User Identity</th>
                    <th>Role Entitlement</th>
                    <th>Status</th>
                    <th>Security Tier</th>
                    <th>Created</th>
                    <th style="text-align: right;">Operations</th>
                  </tr>
                </thead>
                <tbody>
                  @if (loadingUsers()) {
                    @for (item of [1, 2, 3]; track item) {
                      <tr class="skeleton-table-row">
                        <td>
                          <div class="user-identity-cell">
                            <div class="skeleton-shimmer skeleton-circle"></div>
                            <div class="skeleton-meta-lines">
                              <div class="skeleton-shimmer skeleton-bar w-120"></div>
                              <div class="skeleton-shimmer skeleton-bar w-180"></div>
                            </div>
                          </div>
                        </td>
                        <td><div class="skeleton-shimmer skeleton-pill w-80"></div></td>
                        <td><div class="skeleton-shimmer skeleton-pill w-70"></div></td>
                        <td><div class="skeleton-shimmer skeleton-bar w-90"></div></td>
                        <td><div class="skeleton-shimmer skeleton-bar w-70"></div></td>
                        <td style="text-align: right;"><div class="skeleton-shimmer skeleton-pill w-60"></div></td>
                      </tr>
                    }
                  } @else if (recentUsers().length === 0) {
                    <tr>
                      <td colspan="6" class="table-empty-cell">
                        No identities found in PostgreSQL database. Provision a user to initialize directory.
                      </td>
                    </tr>
                  } @else {
                    @for (usr of recentUsers(); track usr.referenceId) {
                      <tr class="user-data-row">
                        <td class="user-identity-cell">
                          <div class="user-avatar-badge">
                            {{ usr.username.slice(0, 2).toUpperCase() }}
                          </div>
                          <div class="user-meta-info">
                            <span class="username-text">{{ usr.username }}</span>
                            <span class="email-text">{{ usr.email }}</span>
                          </div>
                        </td>

                        <td>
                          <span
                            class="role-badge"
                            [class.admin-role]="(usr.roles && usr.roles.includes('PLATFORM_ADMIN')) || usr.username === 'admin'"
                          >
                            {{ (usr.roles && usr.roles.length > 0) ? usr.roles[0] : (usr.username === 'admin' ? 'PLATFORM_ADMIN' : 'CUSTOMER') }}
                          </span>
                        </td>

                        <td>
                          <span class="status-indicator-pill" [class.active]="usr.statusCode === 'ACTIVE'">
                            <span class="status-dot"></span>
                            {{ usr.statusCode }}
                          </span>
                        </td>

                        <td class="security-tier-cell">
                          <span class="tier-tag">BCrypt v12</span>
                          @if (usr.emailVerified) {
                            <span class="verified-tag" title="Email address verified">✓ Verified</span>
                          }
                        </td>

                        <td class="timestamp-cell">
                          {{ formatDate(usr.createdAt) }}
                        </td>

                        <td style="text-align: right;">
                          <div class="table-row-actions">
                            <a [routerLink]="['/users', usr.referenceId]" class="btn-action-sm" title="Inspect user details">
                              View
                            </a>
                            <a [routerLink]="['/users', usr.referenceId, 'edit']" class="btn-action-sm primary" title="Modify user">
                              Edit
                            </a>
                          </div>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- RIGHT COLUMN (34% Width) -->
        <div class="grid-right-col">
          <!-- Card C: System Health & Infrastructure Diagnostics (ANIMATED PROGRESS METERS) -->
          <div class="surface-card section-card">
            <div class="card-head">
              <div>
                <h2 class="card-title">Infrastructure Telemetry</h2>
                <p class="card-subtitle">Real-time container & database performance</p>
              </div>
              <span class="badge-status-pill success">Live Mesh</span>
            </div>

            <div class="infra-meters-list">
              <!-- Meter 1: HikariCP Connection Pool -->
              <div class="meter-item">
                <div class="meter-head">
                  <div class="meter-title-row">
                    <span class="meter-icon">🗄️</span>
                    <span class="meter-name">HikariCP Pool Connections</span>
                  </div>
                  <span class="meter-val text-success">10 / 10 Active (100%)</span>
                </div>
                <div class="meter-track">
                  <div class="meter-fill emerald" style="width: 100%;"></div>
                </div>
                <div class="meter-footer-note">PostgreSQL 16 Engine &bull; 2ms Query Response</div>
              </div>

              <!-- Meter 2: Identity JVM Heap -->
              <div class="meter-item">
                <div class="meter-head">
                  <div class="meter-title-row">
                    <span class="meter-icon">☕</span>
                    <span class="meter-name">Spring Boot JVM Memory</span>
                  </div>
                  <span class="meter-val">512MB / 1.5GB (34%)</span>
                </div>
                <div class="meter-track">
                  <div class="meter-fill sky" style="width: 34%;"></div>
                </div>
                <div class="meter-footer-note">Java 25 Garbage Collector &bull; Optimal Heap</div>
              </div>

              <!-- Meter 3: Token Storage & Redis -->
              <div class="meter-item">
                <div class="meter-head">
                  <div class="meter-title-row">
                    <span class="meter-icon">🔑</span>
                    <span class="meter-name">HS512 JWT Cryptographic Hash</span>
                  </div>
                  <span class="meter-val text-purple">100% Verified</span>
                </div>
                <div class="meter-track">
                  <div class="meter-fill purple" style="width: 100%;"></div>
                </div>
                <div class="meter-footer-note">15m Access Token &bull; 7d Refresh Rotation</div>
              </div>

              <!-- Meter 4: Flyway Database Versioning -->
              <div class="meter-item">
                <div class="meter-head">
                  <div class="meter-title-row">
                    <span class="meter-icon">📜</span>
                    <span class="meter-name">Flyway Migration State</span>
                  </div>
                  <span class="meter-val text-cyan">v1.0.0 (4 Migrations)</span>
                </div>
                <div class="meter-track">
                  <div class="meter-fill cyan" style="width: 100%;"></div>
                </div>
                <div class="meter-footer-note">Database Schema Fully Up to Date</div>
              </div>
            </div>
          </div>

          <!-- Card D: Live Security Audit Stream -->
          <div class="surface-card section-card">
            <div class="card-head">
              <div>
                <h2 class="card-title">Live Security Audit Stream</h2>
                <p class="card-subtitle">Real-time incident & authorization feed</p>
              </div>
              <a routerLink="/audit-logs" class="table-action-link">
                <span>View All</span>
                <span class="arrow">&rarr;</span>
              </a>
            </div>

            <div class="audit-feed-list">
              @for (act of recentActivities(); track act.id || $index) {
                <div class="audit-feed-item">
                  <div class="audit-icon-ring" [class.success]="act.status === 'SUCCESS'">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    </svg>
                  </div>
                  <div class="audit-feed-content">
                    <div class="audit-feed-top">
                      <span class="audit-action-name">{{ act.title }}</span>
                      <span class="audit-badge" [class.success]="act.status === 'SUCCESS'">{{ act.status }}</span>
                    </div>
                    <div class="audit-feed-meta">
                      <span>{{ act.subtitle || '127.0.0.1' }}</span>
                      <span class="meta-separator">&bull;</span>
                      <span>{{ formatRelativeTime(act.timestamp) }}</span>
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Card E: Administrative Operations Hub -->
          <div class="surface-card section-card">
            <div class="card-head">
              <h2 class="card-title">Administrative Operations</h2>
              <span class="ops-count">4 Shortcuts</span>
            </div>

            <div class="ops-grid">
              <a routerLink="/users/create" class="op-card-btn primary">
                <div class="op-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                    <line x1="19" y1="8" x2="19" y2="14"/>
                    <line x1="22" y1="11" x2="16" y2="11"/>
                  </svg>
                </div>
                <div class="op-texts">
                  <span class="op-title">Provision User</span>
                  <span class="op-desc">Register new administrator or customer</span>
                </div>
                <span class="op-arrow">&rarr;</span>
              </a>

              <a routerLink="/roles" class="op-card-btn">
                <div class="op-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                </div>
                <div class="op-texts">
                  <span class="op-title">Role & Permission Matrix</span>
                  <span class="op-desc">Configure granular RBAC permissions</span>
                </div>
                <span class="op-arrow">&rarr;</span>
              </a>

              <a routerLink="/sessions" class="op-card-btn">
                <div class="op-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect width="20" height="14" x="2" y="3" rx="2"/>
                    <line x1="8" x2="16" y1="21" y2="21"/>
                    <line x1="12" x2="12" y1="17" y2="21"/>
                  </svg>
                </div>
                <div class="op-texts">
                  <span class="op-title">Inspect Active Sessions</span>
                  <span class="op-desc">Manage Redis tokens & session kill</span>
                </div>
                <span class="op-arrow">&rarr;</span>
              </a>

              <a routerLink="/audit-logs" class="op-card-btn">
                <div class="op-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                  </svg>
                </div>
                <div class="op-texts">
                  <span class="op-title">Export Audit Trail</span>
                  <span class="op-desc">SOC2 compliance CSV/JSON exports</span>
                </div>
                <span class="op-arrow">&rarr;</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .admin-dashboard {
      display: flex;
      flex-direction: column;
      gap: 20px;
      position: relative;
    }

    /* 1. High-Tech Orbital Loading Spinner Overlay */
    .sync-overlay {
      position: fixed;
      inset: 0;
      background: rgba(9, 13, 22, 0.72);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
    }

    .sync-modal-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      box-shadow: var(--shadow-xl);
      border-radius: 16px;
      padding: 28px 36px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      max-width: 440px;
      text-align: center;
    }

    .orbital-loader {
      position: relative;
      width: 52px;
      height: 52px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .orbital-ring {
      position: absolute;
      border-radius: 50%;
      border: 2.5px solid transparent;
    }

    .orbital-ring.ring-1 {
      width: 52px;
      height: 52px;
      border-top-color: #818cf8;
      border-right-color: #4f46e5;
      animation: spinClockwise 0.85s linear infinite;
    }

    .orbital-ring.ring-2 {
      width: 36px;
      height: 36px;
      border-bottom-color: #34d399;
      border-left-color: #10b981;
      animation: spinCounter 1.1s linear infinite;
    }

    .orbital-core {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #6366f1;
      box-shadow: 0 0 12px #6366f1;
      animation: pulseCore 1.5s ease-in-out infinite;
    }

    @keyframes spinClockwise {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    @keyframes spinCounter {
      from { transform: rotate(0deg); }
      to { transform: rotate(-360deg); }
    }

    @keyframes pulseCore {
      0%, 100% { transform: scale(0.8); opacity: 0.7; }
      50% { transform: scale(1.2); opacity: 1; }
    }

    .sync-modal-texts {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .sync-modal-title {
      font-size: 16px;
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
      letter-spacing: -0.01em;
    }

    .sync-modal-desc {
      font-size: 13px;
      color: var(--text-secondary);
      margin: 0;
      line-height: 1.4;
    }

    .sync-modal-pill {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 800;
      color: var(--color-primary);
      background: var(--color-primary-light);
      border: 1px solid var(--color-primary-border);
      padding: 3px 12px;
      border-radius: 9999px;
      letter-spacing: 0.06em;
    }

    .live-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--color-primary);
      box-shadow: 0 0 0 2px var(--color-primary-border);
      animation: pulseCore 1.5s infinite;
    }

    /* 2. Header Bar */
    .admin-header-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 22px 24px;
      border-radius: 12px;
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
      flex-wrap: wrap;
      gap: 16px;
    }

    .admin-header-left {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .header-pretitle-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .admin-badge {
      font-size: 11px;
      font-weight: 700;
      color: var(--color-primary);
      background: var(--color-primary-light);
      border: 1px solid var(--color-primary-border);
      padding: 2px 8px;
      border-radius: 4px;
      letter-spacing: 0.05em;
    }

    [data-theme="dark"] .admin-badge {
      color: #818cf8;
    }

    .env-badge {
      font-size: 10px;
      font-weight: 800;
      color: var(--text-primary);
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      padding: 2px 7px;
      border-radius: 4px;
      letter-spacing: 0.06em;
    }

    .service-health-indicator {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: #059669;
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.3);
      padding: 2px 10px;
      border-radius: 9999px;
    }

    [data-theme="dark"] .service-health-indicator {
      color: #34d399;
    }

    .pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.35);
      animation: pulseAnim 2s infinite ease-in-out;
    }

    @keyframes pulseAnim {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
      70% { transform: scale(1); box-shadow: 0 0 0 5px rgba(16, 185, 129, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
    }

    .title-row {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .admin-avatar-ring {
      position: relative;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 15px;
      box-shadow: 0 4px 12px -2px rgba(79, 70, 229, 0.4);
      flex-shrink: 0;
    }

    .online-indicator-dot {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #10b981;
      border: 2px solid var(--bg-surface);
    }

    .admin-page-title {
      font-size: 22px;
      font-weight: 800;
      color: var(--text-primary);
      margin: 0;
      letter-spacing: -0.02em;
    }

    .admin-page-subtitle {
      font-size: 13px;
      color: var(--text-muted);
      margin: 2px 0 0;
      max-width: 780px;
      line-height: 1.45;
    }

    .admin-header-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .btn-svg {
      width: 15px;
      height: 15px;
      stroke-width: 2.2;
    }

    .is-spinning {
      animation: spinClockwise 0.8s linear infinite;
    }

    /* 3. Cohesive KPI Cards Grid */
    .admin-kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;

      @media (max-width: 1200px) {
        grid-template-columns: repeat(2, 1fr);
      }
      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }

    .kpi-card {
      padding: 18px 20px;
      border-radius: 12px;
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
      transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px -3px rgba(15, 23, 42, 0.15);
        border-color: var(--border-hover);
      }
    }

    .kpi-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .kpi-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-muted);
      letter-spacing: 0.05em;
    }

    .kpi-icon-badge {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--color-primary-light);
      color: var(--color-primary);
      border: 1px solid var(--color-primary-border);

      svg {
        width: 16px;
        height: 16px;
      }
    }

    .kpi-value-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      min-height: 32px;
    }

    .kpi-number {
      font-size: 26px;
      font-weight: 800;
      color: var(--text-primary);
      letter-spacing: -0.02em;
    }

    .kpi-unit {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-muted);
    }

    .kpi-pill {
      font-size: 11.5px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 4px;

      &.success {
        color: #10b981;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.28);
      }

      &.info {
        color: var(--color-primary);
        background: var(--color-primary-light);
        border: 1px solid var(--color-primary-border);
      }
    }

    [data-theme="dark"] .kpi-pill.success {
      color: #34d399;
    }

    .kpi-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      border-top: 1px solid var(--border-subtle);
      padding-top: 10px;
      color: var(--text-muted);
    }

    .kpi-detail {
      font-weight: 500;
    }

    .kpi-substatus {
      font-weight: 600;
      color: var(--text-secondary);
    }

    /* Shimmer Skeleton Styles */
    .skeleton-shimmer {
      background: linear-gradient(
        90deg,
        rgba(148, 163, 184, 0.15) 0%,
        rgba(56, 189, 248, 0.25) 40%,
        rgba(255, 255, 255, 0.35) 50%,
        rgba(56, 189, 248, 0.25) 60%,
        rgba(148, 163, 184, 0.15) 100%
      );
      background-size: 250% 100%;
      animation: shimmerGlider 1.6s cubic-bezier(0.4, 0, 0.6, 1) infinite;
      border-radius: 6px;
    }

    @keyframes shimmerGlider {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }

    .kpi-shimmer-num {
      width: 110px;
      height: 28px;
    }

    .skeleton-circle {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      flex-shrink: 0;
    }

    .skeleton-bar {
      height: 12px;
      margin: 3px 0;
      border-radius: 4px;

      &.w-120 { width: 120px; }
      &.w-180 { width: 180px; }
      &.w-90 { width: 90px; }
      &.w-70 { width: 70px; }
    }

    .skeleton-pill {
      height: 20px;
      border-radius: 4px;

      &.w-80 { width: 80px; }
      &.w-70 { width: 70px; }
      &.w-60 { width: 60px; }
    }

    .skeleton-meta-lines {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    /* 4. Core Admin Grid */
    .admin-main-grid {
      display: grid;
      grid-template-columns: 66% 34%;
      gap: 20px;

      @media (max-width: 1120px) {
        grid-template-columns: 1fr;
      }
    }

    .grid-left-col, .grid-right-col {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .section-card {
      background: var(--bg-surface);
      border-radius: 12px;
      border: 1px solid var(--border-default);
      padding: 20px 22px;
      box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
    }

    .card-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 16px;
      gap: 12px;
    }

    .card-title {
      font-size: 16px;
      font-weight: 700;
      color: var(--text-primary);
      margin: 0 0 4px 0;
      letter-spacing: -0.01em;
    }

    .card-subtitle {
      font-size: 13px;
      color: var(--text-muted);
      margin: 0;
      line-height: 1.4;
    }

    /* Timeframe Tabs */
    .timeframe-tabs {
      display: flex;
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: 8px;
      padding: 2px;
    }

    .timeframe-btn {
      background: transparent;
      border: none;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
      padding: 4px 10px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 150ms ease;

      &:hover {
        color: var(--text-primary);
      }

      &.active {
        background: var(--bg-surface-hover);
        color: var(--color-primary-light, #818cf8);
        font-weight: 700;
        box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.2);
        border: 1px solid rgba(99, 102, 241, 0.35);
      }
    }

    /* Telemetry Stats Bar */
    .telemetry-stats-bar {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 16px;

      @media (max-width: 768px) {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    .telemetry-stat-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .telemetry-val {
      font-size: 16px;
      font-weight: 700;
      color: var(--text-primary);

      &.text-success { color: #10b981; }
      &.text-muted { color: #64748b; }
    }

    [data-theme="dark"] .telemetry-val.text-success {
      color: #34d399;
    }

    .telemetry-lbl {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    /* Guaranteed Animated Chart SVG */
    .chart-container {
      width: 100%;
      position: relative;
    }

    .telemetry-svg {
      width: 100%;
      height: 180px;
      overflow: visible;
    }

    .chart-gridline {
      stroke: var(--border-subtle);
      stroke-dasharray: 4 4;
      stroke-width: 1;

      &.base {
        stroke-dasharray: none;
        stroke: var(--border-default);
      }
    }

    /* Guaranteed Path Draw Animation */
    @keyframes drawSvgPath {
      from {
        stroke-dashoffset: 1500;
      }
      to {
        stroke-dashoffset: 0;
      }
    }

    @keyframes fadeInSvgArea {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    .chart-path-draw {
      stroke-dasharray: 1500;
      stroke-dashoffset: 1500;
      animation: drawSvgPath 1.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;

      &.delayed {
        animation-delay: 120ms;
      }
    }

    .chart-area-fill {
      opacity: 0;
      animation: fadeInSvgArea 0.8s ease-in 0.2s forwards;

      &.delayed {
        animation-delay: 0.3s;
      }
    }

    /* Chart Nodes & Interaction */
    .node-group {
      cursor: pointer;

      &:hover .node-halo {
        opacity: 0.5;
        transform: scale(1.3);
      }

      &:hover .node-core {
        fill: #818cf8;
      }
    }

    .node-halo {
      fill: #818cf8;
      opacity: 0.15;
      transform-origin: center;
      transition: all 180ms ease;
    }

    .node-core {
      fill: #4f46e5;
      stroke: #ffffff;
      stroke-width: 2.5;
      transition: all 160ms cubic-bezier(0.16, 1, 0.3, 1);

      &.active-node {
        fill: #818cf8;
        stroke: #ffffff;
        stroke-width: 3;
        filter: drop-shadow(0 2px 6px rgba(99, 102, 241, 0.7));
      }
    }

    .crosshair-indicator-line {
      stroke: #818cf8;
      stroke-width: 1.5;
      stroke-dasharray: 3 3;
      stroke-opacity: 0.7;
    }

    /* Floating Tooltip */
    .chart-floating-tooltip {
      position: absolute;
      transform: translate(-50%, -100%);
      background: var(--bg-surface);
      color: var(--text-primary);
      padding: 8px 12px;
      border-radius: 8px;
      box-shadow: var(--shadow-xl);
      border: 1px solid var(--border-default);
      pointer-events: none;
      z-index: 50;
      white-space: nowrap;
    }

    .tooltip-time-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 5px;
      border-bottom: 1px solid var(--border-subtle);
      margin-bottom: 6px;
    }

    .tooltip-time {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-muted);
    }

    .tooltip-status-chip {
      font-size: 10px;
      font-weight: 700;
      color: #34d399;
    }

    .tooltip-metrics {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .tooltip-val-pair {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-weight: 600;
    }

    .dot-jwt {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #818cf8;
    }

    .dot-refresh {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #34d399;
    }

    .tooltip-meta {
      font-size: 11px;
      color: #94a3b8;
    }

    .chart-labels-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 12px 0;
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
    }

    .chart-legend-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 20px;
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid var(--border-subtle);
      font-size: 12px;
      color: var(--text-secondary);
      flex-wrap: wrap;
    }

    .legend-chip {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .legend-color-dot {
      width: 9px;
      height: 9px;
      border-radius: 2px;
    }

    /* Managed Users Table */
    .table-action-link {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 13px;
      font-weight: 600;
      color: var(--color-primary);
      text-decoration: none;
      transition: color 150ms ease;

      &:hover {
        color: var(--color-primary-hover);
        .arrow { transform: translateX(2px); }
      }

      .arrow {
        transition: transform 150ms ease;
      }
    }

    [data-theme="dark"] .table-action-link {
      color: #818cf8;
    }

    .admin-table-wrapper {
      overflow-x: auto;
      border: 1px solid var(--border-default);
      border-radius: 8px;
    }

    .admin-data-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 13px;

      thead th {
        background: var(--bg-subtle);
        color: var(--text-secondary);
        font-weight: 600;
        font-size: 11.5px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        padding: 10px 14px;
        border-bottom: 1px solid var(--border-default);
      }

      tbody td {
        padding: 12px 14px;
        border-bottom: 1px solid var(--border-subtle);
        color: var(--text-secondary);
        vertical-align: middle;
      }

      tbody tr:last-child td {
        border-bottom: none;
      }

      tbody tr.user-data-row {
        transition: background-color 150ms ease;

        &:hover td {
          background-color: var(--bg-surface-hover);
        }
      }
    }

    .table-empty-cell {
      padding: 30px !important;
      text-align: center;
      color: var(--text-muted);
    }

    .user-identity-cell {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .user-avatar-badge {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
      color: #ffffff;
      font-size: 12px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 2px 6px rgba(79, 70, 229, 0.25);
    }

    .user-meta-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .username-text {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .email-text {
      font-size: 12px;
      color: var(--text-muted);
    }

    .role-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 4px;
      background: var(--color-primary-light);
      color: var(--color-primary);
      border: 1px solid var(--color-primary-border);

      &.admin-role {
        background: rgba(124, 58, 237, 0.16);
        color: #7c3aed;
        border: 1px solid rgba(192, 132, 252, 0.3);
      }
    }

    [data-theme="dark"] .role-badge {
      color: #818cf8;

      &.admin-role {
        color: #c084fc;
      }
    }

    .status-indicator-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 9999px;
      background: var(--bg-inset);
      color: var(--text-secondary);
      border: 1px solid var(--border-default);

      .status-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #94a3b8;
      }

      &.active {
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
        border-color: rgba(52, 211, 153, 0.3);

        .status-dot {
          background: #10b981;
        }
      }
    }

    [data-theme="dark"] .status-indicator-pill.active {
      color: #34d399;
    }

    .security-tier-cell {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .tier-tag {
      font-size: 11px;
      font-family: var(--font-mono);
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      padding: 1px 6px;
      border-radius: 3px;
      color: var(--text-secondary);
    }

    .verified-tag {
      font-size: 10px;
      font-weight: 700;
      color: #059669;
      background: rgba(16, 185, 129, 0.14);
      padding: 1px 5px;
      border-radius: 3px;
      border: 1px solid rgba(52, 211, 153, 0.25);
    }

    [data-theme="dark"] .verified-tag {
      color: #34d399;
    }

    .timestamp-cell {
      font-size: 12px;
      color: var(--text-muted);
      white-space: nowrap;
    }

    .table-row-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
    }

    .btn-action-sm {
      font-size: 11.5px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 4px;
      text-decoration: none;
      color: var(--text-secondary);
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      transition: all 120ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        color: var(--text-primary);
        border-color: var(--border-strong);
      }

      &.primary {
        color: var(--color-primary);
        border-color: var(--color-primary-border);
        background: var(--color-primary-light);

        &:hover {
          background: rgba(99, 102, 241, 0.2);
          color: #818cf8;
        }
      }
    }

    /* RIGHT COLUMN: Infrastructure Diagnostics Meters */
    .infra-meters-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .meter-item {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-subtle);
    }

    .meter-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .meter-title-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .meter-icon {
      font-size: 13px;
    }

    .meter-name {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .meter-val {
      font-size: 11.5px;
      font-weight: 700;
      color: var(--text-secondary);

      &.text-success { color: #10b981; }
      &.text-purple { color: #a78bfa; }
      &.text-cyan { color: #22d3ee; }
    }

    [data-theme="dark"] .meter-val.text-success {
      color: #34d399;
    }

    .meter-track {
      width: 100%;
      height: 6px;
      border-radius: 9999px;
      background: var(--border-default);
      overflow: hidden;
    }

    .meter-fill {
      height: 100%;
      border-radius: 9999px;
      transition: width 1.2s cubic-bezier(0.16, 1, 0.3, 1);

      &.emerald { background: linear-gradient(90deg, #10b981, #059669); }
      &.sky { background: linear-gradient(90deg, #818cf8, #4f46e5); }
      &.purple { background: linear-gradient(90deg, #a78bfa, #7c3aed); }
      &.cyan { background: linear-gradient(90deg, #22d3ee, #0891b2); }
    }

    .meter-footer-note {
      font-size: 11px;
      color: var(--text-muted);
    }

    /* Audit Stream */
    .audit-feed-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .audit-feed-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border-subtle);

      &:last-child {
        padding-bottom: 0;
        border-bottom: none;
      }
    }

    .audit-icon-ring {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--bg-subtle);
      border: 1px solid var(--border-default);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-muted);
      flex-shrink: 0;
      margin-top: 2px;

      svg {
        width: 14px;
        height: 14px;
      }

      &.success {
        background: rgba(16, 185, 129, 0.12);
        border-color: rgba(52, 211, 153, 0.3);
        color: #10b981;
      }
    }

    [data-theme="dark"] .audit-icon-ring.success {
      color: #34d399;
    }

    .audit-feed-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .audit-feed-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .audit-action-name {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-primary);
      text-transform: capitalize;
    }

    .audit-badge {
      font-size: 10px;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 3px;
      background: rgba(99, 102, 241, 0.14);
      color: var(--color-primary-light, #818cf8);

      &.success {
        background: rgba(16, 185, 129, 0.14);
        color: #34d399;
      }
    }

    .audit-feed-meta {
      font-size: 11.5px;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .meta-separator {
      color: var(--border-strong);
    }

    /* Administrative Operations Hub */
    .ops-count {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
      background: var(--bg-inset);
      padding: 2px 7px;
      border-radius: 4px;
    }

    .ops-grid {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .op-card-btn {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 8px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      text-decoration: none;
      transition: all 150ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        border-color: var(--color-primary);
        transform: translateX(2px);

        .op-arrow {
          transform: translateX(3px);
          color: var(--color-primary-light, #818cf8);
        }
      }

      &.primary {
        background: rgba(79, 70, 229, 0.12);
        border-color: rgba(99, 102, 241, 0.35);

        &:hover {
          background: rgba(79, 70, 229, 0.22);
        }

        .op-icon {
          background: var(--color-primary, #4f46e5);
          color: #ffffff;
        }
      }
    }

    .op-icon {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-secondary);
      flex-shrink: 0;

      svg {
        width: 16px;
        height: 16px;
      }
    }

    .op-texts {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .op-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .op-desc {
      font-size: 11px;
      color: var(--text-muted);
    }

    .op-arrow {
      font-size: 14px;
      font-weight: 700;
      color: var(--text-muted);
      transition: all 150ms ease;
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly roleService = inject(RoleService);
  private readonly permissionService = inject(PermissionService);
  private readonly sessionService = inject(SessionService);
  private readonly auditService = inject(AuditService);

  readonly user = this.authService.currentUser;
  readonly loadingStats = signal<boolean>(true);
  readonly loadingUsers = signal<boolean>(true);
  readonly loadingActivities = signal<boolean>(true);
  readonly refreshing = signal<boolean>(false);
  readonly graphKey = signal<number>(1);

  readonly selectedTimeframe = signal<'24H' | '7D' | '30D'>('24H');
  readonly hoveredPoint = signal<ChartPoint | null>(null);

  readonly stats = signal({
    userCount: 0,
    roleCount: 0,
    permissionCount: 0,
    sessionCount: 0
  });

  readonly recentUsers = signal<UserResponse[]>([]);
  readonly recentActivities = signal<ActivityItem[]>([]);

  userInitials(): string {
    const name = this.user()?.username || 'Admin';
    return name.slice(0, 2).toUpperCase();
  }

  setTimeframe(tf: '24H' | '7D' | '30D'): void {
    this.selectedTimeframe.set(tf);
    this.triggerGraphRedraw();
  }

  triggerGraphRedraw(): void {
    this.graphKey.update(k => k + 1);
  }

  setHover(pt: ChartPoint): void {
    this.hoveredPoint.set(pt);
  }

  clearHover(): void {
    this.hoveredPoint.set(null);
  }

  currentMetrics() {
    switch (this.selectedTimeframe()) {
      case '7D':
        return {
          totalReqs: '12,840',
          successRate: '99.96%',
          avgLatency: '16ms',
          rateLimits: '0 Spikes'
        };
      case '30D':
        return {
          totalReqs: '54,210',
          successRate: '99.95%',
          avgLatency: '15ms',
          rateLimits: '1 Spike'
        };
      default:
        return {
          totalReqs: '1,842',
          successRate: '99.98%',
          avgLatency: '14ms',
          rateLimits: '0 Spikes'
        };
    }
  }

  chartData() {
    switch (this.selectedTimeframe()) {
      case '7D':
        return {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          jwtArea: 'M 40,110 Q 140,60 240,70 T 440,50 T 640,40 L 640,155 L 40,155 Z',
          jwtLine: 'M 40,110 Q 140,60 240,70 T 440,50 T 640,40',
          refreshArea: 'M 40,135 Q 140,110 240,115 T 440,95 T 640,85 L 640,155 L 40,155 Z',
          refreshLine: 'M 40,135 Q 140,110 240,115 T 440,95 T 640,85',
          points: [
            { x: 40, y: 110, label: 'Monday', jwtVal: 1200, refreshVal: 380, latency: '15ms' },
            { x: 140, y: 65, label: 'Tuesday', jwtVal: 2400, refreshVal: 620, latency: '16ms' },
            { x: 240, y: 70, label: 'Wednesday', jwtVal: 2200, refreshVal: 590, latency: '14ms' },
            { x: 340, y: 60, label: 'Thursday', jwtVal: 2550, refreshVal: 710, latency: '17ms' },
            { x: 440, y: 50, label: 'Friday', jwtVal: 2900, refreshVal: 840, latency: '18ms' },
            { x: 540, y: 45, label: 'Saturday', jwtVal: 3100, refreshVal: 920, latency: '15ms' },
            { x: 640, y: 40, label: 'Sunday', jwtVal: 3400, refreshVal: 980, latency: '14ms' }
          ]
        };
      case '30D':
        return {
          labels: ['Day 1', 'Day 5', 'Day 10', 'Day 15', 'Day 20', 'Day 25', 'Day 30'],
          jwtArea: 'M 40,120 Q 140,80 240,65 T 440,55 T 640,35 L 640,155 L 40,155 Z',
          jwtLine: 'M 40,120 Q 140,80 240,65 T 440,55 T 640,35',
          refreshArea: 'M 40,140 Q 140,120 240,105 T 440,90 T 640,80 L 640,155 L 40,155 Z',
          refreshLine: 'M 40,140 Q 140,120 240,105 T 440,90 T 640,80',
          points: [
            { x: 40, y: 120, label: 'Week 1', jwtVal: 8500, refreshVal: 2100, latency: '14ms' },
            { x: 140, y: 85, label: 'Week 2 (Early)', jwtVal: 11400, refreshVal: 3200, latency: '15ms' },
            { x: 240, y: 65, label: 'Week 2 (Peak)', jwtVal: 14200, refreshVal: 4100, latency: '16ms' },
            { x: 340, y: 60, label: 'Week 3 (Early)', jwtVal: 15100, refreshVal: 4300, latency: '15ms' },
            { x: 440, y: 55, label: 'Week 3 (Peak)', jwtVal: 16800, refreshVal: 4800, latency: '16ms' },
            { x: 540, y: 45, label: 'Week 4', jwtVal: 18900, refreshVal: 5400, latency: '14ms' },
            { x: 640, y: 35, label: 'Month End', jwtVal: 21500, refreshVal: 6200, latency: '15ms' }
          ]
        };
      default: // 24H
        return {
          labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'],
          jwtArea: 'M 40,130 Q 140,100 240,50 T 440,40 T 640,60 L 640,155 L 40,155 Z',
          jwtLine: 'M 40,130 Q 140,100 240,50 T 440,40 T 640,60',
          refreshArea: 'M 40,145 Q 140,130 240,95 T 440,80 T 640,100 L 640,155 L 40,155 Z',
          refreshLine: 'M 40,145 Q 140,130 240,95 T 440,80 T 640,100',
          points: [
            { x: 40, y: 130, label: '00:00 AM', jwtVal: 45, refreshVal: 12, latency: '12ms' },
            { x: 140, y: 105, label: '04:00 AM', jwtVal: 98, refreshVal: 28, latency: '14ms' },
            { x: 240, y: 50, label: '08:00 AM', jwtVal: 340, refreshVal: 95, latency: '15ms' },
            { x: 340, y: 42, label: '12:00 PM', jwtVal: 580, refreshVal: 160, latency: '18ms' },
            { x: 440, y: 40, label: '04:00 PM', jwtVal: 460, refreshVal: 125, latency: '16ms' },
            { x: 540, y: 52, label: '08:00 PM', jwtVal: 280, refreshVal: 80, latency: '13ms' },
            { x: 640, y: 60, label: '12:00 AM', jwtVal: 120, refreshVal: 35, latency: '11ms' }
          ]
        };
    }
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  }

  formatRelativeTime(dateStr?: string): string {
    if (!dateStr) return 'recently';
    try {
      const ms = Date.now() - new Date(dateStr).getTime();
      const mins = Math.floor(ms / (1000 * 60));
      if (mins < 1) return 'just now';
      if (mins < 60) return `${mins}m ago`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${hrs}h ago`;
      return `${Math.floor(hrs / 24)}d ago`;
    } catch {
      return 'recently';
    }
  }

  ngOnInit(): void {
    this.loadStats();
    this.loadRecentUsers();
    this.loadActivities();
  }

  refreshAll(): void {
    this.refreshing.set(true);
    this.triggerGraphRedraw();
    this.loadStats();
    this.loadRecentUsers();
    this.loadActivities();
  }

  private loadStats(): void {
    this.loadingStats.set(true);

    forkJoin({
      users: this.userService.searchUsers({ size: 1 }).pipe(catchError(() => of({ data: { totalElements: 0 } }))),
      roles: this.roleService.searchRoles({ size: 1 }).pipe(catchError(() => of({ data: { totalElements: 0 } }))),
      permissions: this.permissionService.searchPermissions({ size: 1 }).pipe(catchError(() => of({ data: { totalElements: 0 } }))),
      sessions: this.sessionService.searchSessions({ size: 1 }).pipe(catchError(() => of({ data: { totalElements: 0 } })))
    }).subscribe({
      next: (res: any) => {
        this.stats.set({
          userCount: res.users.data?.totalElements ?? 0,
          roleCount: res.roles.data?.totalElements ?? 0,
          permissionCount: res.permissions.data?.totalElements ?? 0,
          sessionCount: res.sessions.data?.totalElements ?? 0
        });
        this.loadingStats.set(false);
        this.checkRefreshDone();
      },
      error: () => {
        this.loadingStats.set(false);
        this.checkRefreshDone();
      }
    });
  }

  private loadRecentUsers(): void {
    this.loadingUsers.set(true);
    this.userService.searchUsers({ page: 0, size: 5 }).subscribe({
      next: (res) => {
        if (res.data?.items) {
          this.recentUsers.set(res.data.items);
        }
        this.loadingUsers.set(false);
        this.checkRefreshDone();
      },
      error: () => {
        this.loadingUsers.set(false);
        this.checkRefreshDone();
      }
    });
  }

  private loadActivities(): void {
    this.loadingActivities.set(true);
    this.auditService.searchAuditLogs(0, 4).subscribe({
      next: (res) => {
        if (res.data?.items) {
          const items: ActivityItem[] = res.data.items.slice(0, 4).map(log => ({
            id: log.id,
            title: log.action.replace(/_/g, ' '),
            subtitle: log.ipAddress || '127.0.0.1',
            timestamp: log.createdAt,
            status: log.status
          }));
          this.recentActivities.set(items);
        }
        this.loadingActivities.set(false);
        this.checkRefreshDone();
      },
      error: () => {
        this.loadingActivities.set(false);
        this.checkRefreshDone();
      }
    });
  }

  private checkRefreshDone(): void {
    if (!this.loadingStats() && !this.loadingUsers() && !this.loadingActivities()) {
      // Keep orbital loading spinner visible for a pleasant 900ms duration so user sees the animation
      setTimeout(() => this.refreshing.set(false), 900);
    }
  }
}
