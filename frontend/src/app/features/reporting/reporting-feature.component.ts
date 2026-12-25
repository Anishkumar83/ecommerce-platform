import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';

@Component({
  selector: 'app-reporting-feature',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <div class="breadcrumb">
            <span class="breadcrumb-item">Reports</span>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-current">{{ pageTitle() }}</span>
          </div>
          <h1 class="page-title">{{ pageTitle() }}</h1>
          <p class="page-subtitle">{{ pageSubtitle() }}</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" routerLink="/reports/dashboard">
            Back to Dashboard
          </button>
          <button class="btn btn-primary">
            + Action
          </button>
        </div>
      </div>

      <div class="surface-card placeholder-card">
        <div class="feature-icon">📊</div>
        <h2>{{ pageTitle() }} Workspace</h2>
        <p>Operational workspace for SQL lakehouse queries, ad-hoc pivot tables, telemetry filters and bulk data exports.</p>
        <div class="action-row">
          <a routerLink="/reports/dashboard" class="btn btn-primary">View Reports Dashboard</a>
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
    .placeholder-card {
      padding: var(--space-12);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-default);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .feature-icon {
      font-size: 48px;
      margin-bottom: var(--space-4);
    }
    .placeholder-card h2 {
      font-size: var(--font-size-xl);
      color: var(--text-primary);
      margin: 0 0 var(--space-2) 0;
    }
    .placeholder-card p {
      color: var(--text-muted);
      max-width: 500px;
      margin: 0 0 var(--space-6) 0;
    }
  `]
})
export class ReportingFeatureComponent {
  private readonly route = inject(ActivatedRoute);

  pageTitle(): string {
    const path = this.route.snapshot.routeConfig?.path || '';
    if (path.includes('analytics')) return 'Analytics Explorer';
    if (path.includes('exports')) return 'Data Exports & Lakehouse Sync';
    return 'Standard Reports';
  }

  pageSubtitle(): string {
    const path = this.route.snapshot.routeConfig?.path || '';
    if (path.includes('analytics')) return 'Interactive multidimensional queries and visual charts';
    if (path.includes('exports')) return 'Extract enterprise datasets in CSV, JSON and Apache Parquet formats';
    return 'Automated scheduled reports and audit logs for executive review';
  }
}
