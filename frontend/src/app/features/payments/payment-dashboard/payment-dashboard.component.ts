import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface TransactionItem {
  id: string;
  referenceId: string;
  payerName: string;
  amount: number;
  currency: string;
  method: 'CARD' | 'UPI' | 'NETBANKING' | 'WALLET';
  status: 'SETTLED' | 'PENDING' | 'REFUNDED' | 'FAILED';
  timestamp: string;
}

@Component({
  selector: 'app-payment-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="breadcrumb">
            <span class="breadcrumb-item">Payments</span>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-current">Dashboard</span>
          </div>
          <h1 class="page-title">Payments & Financial Settlements</h1>
          <p class="page-subtitle">Monitor transaction flows, gateways, payouts, dispute reconciliations and refunds</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" routerLink="/payment/methods">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <rect width="20" height="14" x="2" y="5" rx="2"/>
              <line x1="2" x2="22" y1="10" y2="10"/>
            </svg>
            Gateways & Methods
          </button>
          <button class="btn btn-secondary" routerLink="/payment/refunds">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83"/>
            </svg>
            Refunds & Disputes
          </button>
          <button class="btn btn-primary" routerLink="/payment/transactions">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
            All Transactions
          </button>
        </div>
      </div>

      <!-- Telemetry Metric Cards -->
      <div class="stats-grid">
        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(20, 184, 166, 0.15); color: #14b8a6;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect width="20" height="14" x="2" y="5" rx="2"/>
              <line x1="2" x2="22" y1="10" y2="10"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Processed Today</span>
            <span class="metric-value">\$48,290</span>
            <span class="metric-trend text-positive">↑ 12.4% vs last week</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Success Rate</span>
            <span class="metric-value">99.4%</span>
            <span class="metric-trend text-positive">Peak gateway health</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(99, 102, 241, 0.15); color: #4f46e5;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Pending Settlements</span>
            <span class="metric-value">\$12,840</span>
            <span class="metric-trend text-neutral">T+1 Batch cycle</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(239, 68, 68, 0.15); color: #ef4444;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Dispute Claims</span>
            <span class="metric-value">2</span>
            <span class="metric-trend text-danger">0.02% volume</span>
          </div>
        </div>
      </div>

      <!-- Main Content Card: Recent Transactions -->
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
              placeholder="Search by Reference ID, payer or gateway..."
              class="search-input"
            />
          </div>
          <div class="toolbar-actions">
            <button class="btn btn-sm btn-secondary" routerLink="/payment/transactions">Export Ledger</button>
          </div>
        </div>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Reference ID</th>
                <th>Payer</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Timestamp</th>
                <th class="text-right">Receipt</th>
              </tr>
            </thead>
            <tbody>
              @for (tx of filteredTransactions(); track tx.id) {
                <tr>
                  <td>
                    <code>{{ tx.referenceId }}</code>
                  </td>
                  <td>
                    <span class="font-semibold text-primary">{{ tx.payerName }}</span>
                  </td>
                  <td class="font-semibold">\${{ tx.amount.toFixed(2) }} {{ tx.currency }}</td>
                  <td>
                    <span class="method-tag">{{ tx.method }}</span>
                  </td>
                  <td>
                    <span class="status-badge" [class]="'badge-' + tx.status.toLowerCase()">
                      {{ tx.status }}
                    </span>
                  </td>
                  <td>{{ tx.timestamp }}</td>
                  <td class="text-right">
                    <button class="btn-icon-sm" title="View Transaction Audit">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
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
    .text-danger { color: var(--color-danger); }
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

    .method-tag {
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

      &.badge-settled {
        background-color: rgba(16, 185, 129, 0.15);
        color: #10b981;
      }
      &.badge-pending {
        background-color: rgba(245, 158, 11, 0.15);
        color: #f59e0b;
      }
      &.badge-refunded {
        background-color: rgba(99, 102, 241, 0.15);
        color: #6366f1;
      }
      &.badge-failed {
        background-color: rgba(239, 68, 68, 0.15);
        color: #ef4444;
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
export class PaymentDashboardComponent {
  searchQuery = '';

  readonly transactions = signal<TransactionItem[]>([
    { id: 'TX-881', referenceId: 'PAY-REF-2026-881', payerName: 'Starlight Retailers Inc.', amount: 1420.00, currency: 'USD', method: 'CARD', status: 'SETTLED', timestamp: '5 mins ago' },
    { id: 'TX-882', referenceId: 'PAY-REF-2026-882', payerName: 'Kavita Patel', amount: 84.50, currency: 'USD', method: 'UPI', status: 'SETTLED', timestamp: '12 mins ago' },
    { id: 'TX-883', referenceId: 'PAY-REF-2026-883', payerName: 'Nordic Goods Nordic Co.', amount: 3200.00, currency: 'USD', method: 'NETBANKING', status: 'PENDING', timestamp: '34 mins ago' },
    { id: 'TX-884', referenceId: 'PAY-REF-2026-884', payerName: 'Liam O’Connor', amount: 65.00, currency: 'USD', method: 'WALLET', status: 'SETTLED', timestamp: '1 hour ago' },
    { id: 'TX-885', referenceId: 'PAY-REF-2026-885', payerName: 'Apex Studio Design', amount: 450.00, currency: 'USD', method: 'CARD', status: 'REFUNDED', timestamp: '3 hours ago' }
  ]);

  filteredTransactions(): TransactionItem[] {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.transactions();
    return this.transactions().filter(t =>
      t.referenceId.toLowerCase().includes(t.referenceId) ||
      t.payerName.toLowerCase().includes(q)
    );
  }
}
