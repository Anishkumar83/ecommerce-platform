import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface ReportTemplate {
  id: string;
  name: string;
  category: 'FINANCE' | 'INVENTORY' | 'ECOSYSTEM' | 'SECURITY';
  frequency: 'HOURLY' | 'DAILY' | 'WEEKLY' | 'ON_DEMAND';
  lastGenerated: string;
  format: 'CSV' | 'PDF' | 'JSON' | 'PARQUET';
}

@Component({
  selector: 'app-reporting-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="breadcrumb">
            <span class="breadcrumb-item">Reports</span>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-current">Dashboard</span>
          </div>
          <h1 class="page-title">Reports & Business Analytics</h1>
          <p class="page-subtitle">Platform intelligence, custom data exploration, scheduled audits and executive summaries</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" routerLink="/reports/analytics">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <line x1="18" x2="18" y1="20" y2="10"/>
              <line x1="12" x2="12" y1="20" y2="4"/>
              <line x1="6" x2="6" y1="20" y2="14"/>
            </svg>
            Analytics Explorer
          </button>
          <button class="btn btn-secondary" routerLink="/reports/exports">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" x2="12" y1="15" y2="3"/>
            </svg>
            Data Exports
          </button>
          <button class="btn btn-primary" routerLink="/reports/list">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            Generate Report
          </button>
        </div>
      </div>

      <!-- Telemetry Metric Cards -->
      <div class="stats-grid">
        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(99, 102, 241, 0.15); color: #6366f1;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Scheduled Reports</span>
            <span class="metric-value">24</span>
            <span class="metric-trend text-positive">All operational</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Generated (24h)</span>
            <span class="metric-value">168</span>
            <span class="metric-trend text-positive">100% delivered</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(6, 182, 212, 0.15); color: #06b6d4;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" x2="12" y1="15" y2="3"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Data Synced</span>
            <span class="metric-value">4.2 GB</span>
            <span class="metric-trend text-neutral">Lakehouse partition</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Query Latency</span>
            <span class="metric-value">42ms</span>
            <span class="metric-trend text-positive">99th percentile</span>
          </div>
        </div>
      </div>

      <!-- Main Content Card: Standard Reports Catalog -->
      <div class="surface-card table-section">
        <div class="section-toolbar">
          <div class="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="search-icon">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Search reports by title or category..."
              class="search-input"
            />
          </div>
          <div class="toolbar-actions">
            <button class="btn btn-sm btn-secondary" routerLink="/reports/list">View All Templates</button>
          </div>
        </div>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Report Title</th>
                <th>Category</th>
                <th>Cadence</th>
                <th>Format</th>
                <th>Last Generated</th>
                <th class="text-right">Download</th>
              </tr>
            </thead>
            <tbody>
              @for (rep of filteredReports(); track rep.id) {
                <tr>
                  <td>
                    <span class="font-semibold text-primary">{{ rep.name }}</span>
                  </td>
                  <td>
                    <span class="category-pill">{{ rep.category }}</span>
                  </td>
                  <td>{{ rep.frequency }}</td>
                  <td>
                    <span class="format-badge">{{ rep.format }}</span>
                  </td>
                  <td>{{ rep.lastGenerated }}</td>
                  <td class="text-right">
                    <button class="btn-icon-sm" title="Download Report">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/>
                        <line x1="12" x2="12" y1="15" y2="3"/>
                      </svg>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-container {
      padding: var(--space-6);
      max-width: 1400px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: var(--space-6);
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .breadcrumb {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      margin-bottom: 4px;
    }

    .page-title {
      font-size: var(--font-size-2xl);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0 0 4px 0;
    }

    .page-subtitle {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      margin: 0;
    }

    .header-actions {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: var(--space-4);
      margin-bottom: var(--space-6);
    }

    .metric-card {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      padding: var(--space-4);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-default);
    }

    .metric-icon-wrap {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-lg);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      svg {
        width: 24px;
        height: 24px;
      }
    }

    .metric-content {
      display: flex;
      flex-direction: column;
    }

    .metric-label {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      font-weight: 500;
    }

    .metric-value {
      font-size: var(--font-size-2xl);
      font-weight: 700;
      color: var(--text-primary);
      line-height: 1.2;
    }

    .metric-trend {
      font-size: 11px;
      margin-top: 2px;
    }

    .text-positive { color: var(--color-success); }
    .text-neutral { color: var(--text-muted); }

    .table-section {
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-default);
      overflow: hidden;
    }

    .section-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
      gap: var(--space-4);
    }

    .search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      background-color: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: 6px 12px;
      width: 100%;
      max-width: 380px;

      .search-icon {
        width: 14px;
        height: 14px;
        color: var(--text-muted);
      }

      .search-input {
        border: none;
        background: transparent;
        outline: none;
        width: 100%;
        font-size: var(--font-size-xs);
        color: var(--text-primary);
      }
    }

    .table-container {
      overflow-x: auto;
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-size-sm);

      th {
        text-align: left;
        padding: 12px 16px;
        background-color: var(--bg-inset);
        color: var(--text-muted);
        font-weight: 600;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        border-bottom: 1px solid var(--border-default);
      }

      td {
        padding: 12px 16px;
        border-bottom: 1px solid var(--border-subtle);
        color: var(--text-secondary);
      }

      tr:hover td {
        background-color: var(--bg-surface-hover);
      }
    }

    .category-pill {
      font-size: 10px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
    }

    .format-badge {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: var(--radius-xs);
      background-color: rgba(99, 102, 241, 0.15);
      color: #6366f1;
    }

    .btn-icon-sm {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 4px;
      border-radius: var(--radius-sm);

      svg {
        width: 15px;
        height: 15px;
      }

      &:hover {
        color: var(--color-primary);
        background-color: var(--bg-inset);
      }
    }
  `]
})
export class ReportingDashboardComponent {
  searchQuery = '';

  readonly reports = signal<ReportTemplate[]>([
    { id: 'REP-01', name: 'Executive Revenue & GMV Ledger', category: 'FINANCE', frequency: 'DAILY', format: 'CSV', lastGenerated: 'Today at 06:00' },
    { id: 'REP-02', name: 'Warehouse Fulfillment SLA Benchmark', category: 'INVENTORY', frequency: 'WEEKLY', format: 'PDF', lastGenerated: 'Monday at 08:30' },
    { id: 'REP-03', name: 'Partner Onboarding Pipeline Velocities', category: 'ECOSYSTEM', frequency: 'DAILY', format: 'JSON', lastGenerated: 'Today at 07:15' },
    { id: 'REP-04', name: 'Security Audit & IAM Session Access Trail', category: 'SECURITY', frequency: 'HOURLY', format: 'PARQUET', lastGenerated: '15 mins ago' }
  ]);

  filteredReports(): ReportTemplate[] {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.reports();
    return this.reports().filter(r =>
      r.name.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q)
    );
  }
}
