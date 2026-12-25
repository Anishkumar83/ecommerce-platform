import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface CampaignItem {
  id: string;
  code: string;
  name: string;
  type: 'DISCOUNT' | 'FLASH_SALE' | 'COUPON' | 'CASHBACK';
  discountValue: string;
  status: 'ACTIVE' | 'SCHEDULED' | 'PAUSED' | 'EXPIRED';
  conversions: number;
  revenue: number;
}

@Component({
  selector: 'app-campaign-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="breadcrumb">
            <span class="breadcrumb-item">Campaigns</span>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-current">Dashboard</span>
          </div>
          <h1 class="page-title">Marketing Campaigns & Promotions</h1>
          <p class="page-subtitle">Create growth promotions, coupon codes, flash discounts and seasonal marketing pushes</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" routerLink="/campaign/discounts">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <path d="M19 5 5 19"/>
              <circle cx="6.5" cy="6.5" r="2.5"/>
              <circle cx="17.5" cy="17.5" r="2.5"/>
            </svg>
            Discounts
          </button>
          <button class="btn btn-secondary" routerLink="/campaign/coupons">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <rect width="20" height="12" x="2" y="6" rx="2"/>
              <path d="M12 12h.01"/>
            </svg>
            Coupons
          </button>
          <button class="btn btn-primary" routerLink="/campaign/list">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <path d="m3 11 18-5v12L3 13v-2z"/>
              <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>
            </svg>
            Create Campaign
          </button>
        </div>
      </div>

      <!-- Telemetry Metric Cards -->
      <div class="stats-grid">
        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(236, 72, 153, 0.15); color: #ec4899;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="m3 11 18-5v12L3 13v-2z"/>
              <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Active Promotions</span>
            <span class="metric-value">12</span>
            <span class="metric-trend text-positive">4 scheduled soon</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Campaign Revenue</span>
            <span class="metric-value">\$114.6K</span>
            <span class="metric-trend text-positive">↑ 22% ROI</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(99, 102, 241, 0.15); color: #4f46e5;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Redemptions</span>
            <span class="metric-value">4,810</span>
            <span class="metric-trend text-positive">High engagement</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Avg Conversion</span>
            <span class="metric-value">6.8%</span>
            <span class="metric-trend text-neutral">Top tier benchmark</span>
          </div>
        </div>
      </div>

      <!-- Main Content Card: Running Campaigns -->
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
              placeholder="Search campaigns by code, name or type..."
              class="search-input"
            />
          </div>
          <div class="toolbar-actions">
            <button class="btn btn-sm btn-secondary" routerLink="/campaign/list">Manage All</button>
          </div>
        </div>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Code</th>
                <th>Type</th>
                <th>Discount</th>
                <th>Conversions</th>
                <th>Revenue</th>
                <th>Status</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              @for (camp of filteredCampaigns(); track camp.id) {
                <tr>
                  <td>
                    <span class="font-semibold text-primary">{{ camp.name }}</span>
                  </td>
                  <td><code>{{ camp.code }}</code></td>
                  <td>
                    <span class="type-pill">{{ camp.type }}</span>
                  </td>
                  <td class="font-semibold">{{ camp.discountValue }}</td>
                  <td>{{ camp.conversions.toLocaleString() }}</td>
                  <td class="font-semibold">\${{ camp.revenue.toLocaleString() }}</td>
                  <td>
                    <span class="status-badge" [class]="'badge-' + camp.status.toLowerCase()">
                      {{ camp.status }}
                    </span>
                  </td>
                  <td class="text-right">
                    <button class="btn-icon-sm" title="Edit Campaign">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 20h9"/>
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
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

    .type-pill {
      font-size: 10px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
    }

    .status-badge {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      text-transform: uppercase;

      &.badge-active {
        background-color: rgba(16, 185, 129, 0.15);
        color: #10b981;
      }
      &.badge-scheduled {
        background-color: rgba(99, 102, 241, 0.15);
        color: #4f46e5;
      }
      &.badge-paused {
        background-color: rgba(245, 158, 11, 0.15);
        color: #f59e0b;
      }
      &.badge-expired {
        background-color: rgba(100, 116, 139, 0.15);
        color: #64748b;
      }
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
export class CampaignDashboardComponent {
  searchQuery = '';

  readonly campaigns = signal<CampaignItem[]>([
    { id: 'CMP-701', code: 'FALL-FEST-25', name: 'Autumn Merch Blowout 2026', type: 'DISCOUNT', discountValue: '25% OFF', status: 'ACTIVE', conversions: 2410, revenue: 58900 },
    { id: 'CMP-702', code: 'WELCOME-CREATOR', name: 'New Partner Onboarding Promo', type: 'COUPON', discountValue: '\$50 Credit', status: 'ACTIVE', conversions: 890, revenue: 24100 },
    { id: 'CMP-703', code: 'FLASH-WEEKEND', name: '48-Hour Weekend Electronics Sprint', type: 'FLASH_SALE', discountValue: 'Up to 40%', status: 'SCHEDULED', conversions: 0, revenue: 0 },
    { id: 'CMP-704', code: 'CASHBACK-TIER1', name: 'Prime Member Cashback Blitz', type: 'CASHBACK', discountValue: '5% Points', status: 'ACTIVE', conversions: 1510, revenue: 31600 }
  ]);

  filteredCampaigns(): CampaignItem[] {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.campaigns();
    return this.campaigns().filter(c =>
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.type.toLowerCase().includes(q)
    );
  }
}
