import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface OrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  itemsCount: number;
  status: 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'RETURNED';
  createdAt: string;
}

@Component({
  selector: 'app-order-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="breadcrumb">
            <span class="breadcrumb-item">Orders</span>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-current">Dashboard</span>
          </div>
          <h1 class="page-title">Order Management & Fulfillment</h1>
          <p class="page-subtitle">Track customer orders, manage parcel fulfillment, shipments, and returns</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" routerLink="/order/fulfillment">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <rect width="16" height="13" x="1" y="4" rx="2"/>
              <polygon points="17 8 20 8 23 11 23 17 17 17 17 8"/>
              <circle cx="5.5" cy="18.5" r="2.5"/>
              <circle cx="18.5" cy="18.5" r="2.5"/>
            </svg>
            Dispatch Fulfillment
          </button>
          <button class="btn btn-secondary" routerLink="/order/returns">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <polyline points="1 4 1 10 7 10"/>
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
            </svg>
            Returns
          </button>
          <button class="btn btn-primary" routerLink="/order/list">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <circle cx="8" cy="21" r="1"/>
              <circle cx="19" cy="21" r="1"/>
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
            </svg>
            View All Orders
          </button>
        </div>
      </div>

      <!-- Telemetry Metric Cards -->
      <div class="stats-grid">
        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(6, 182, 212, 0.15); color: #06b6d4;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="8" cy="21" r="1"/>
              <circle cx="19" cy="21" r="1"/>
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Today's Orders</span>
            <span class="metric-value">342</span>
            <span class="metric-trend text-positive">↑ 8.2% vs yesterday</span>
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
            <span class="metric-label">Awaiting Fulfillment</span>
            <span class="metric-value">49</span>
            <span class="metric-trend text-warning">In processing queue</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(99, 102, 241, 0.15); color: #6366f1;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect width="16" height="13" x="1" y="4" rx="2"/>
              <polygon points="17 8 20 8 23 11 23 17 17 17 17 8"/>
              <circle cx="5.5" cy="18.5" r="2.5"/>
              <circle cx="18.5" cy="18.5" r="2.5"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">In Transit</span>
            <span class="metric-value">188</span>
            <span class="metric-trend text-positive">Carrier scanned</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Fulfilled This Week</span>
            <span class="metric-value">1,940</span>
            <span class="metric-trend text-positive">99.1% on-time dispatch</span>
          </div>
        </div>
      </div>

      <!-- Main Content Card: Recent Orders -->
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
              placeholder="Search by Order #, customer name or email..."
              class="search-input"
            />
          </div>
          <div class="toolbar-actions">
            <button class="btn btn-sm btn-secondary" routerLink="/order/list">Explore All Orders</button>
          </div>
        </div>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Placed At</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (order of filteredOrders(); track order.id) {
                <tr>
                  <td>
                    <span class="order-number font-semibold">{{ order.orderNumber }}</span>
                  </td>
                  <td>
                    <div class="customer-cell">
                      <span class="customer-name font-semibold">{{ order.customerName }}</span>
                      <span class="customer-email">{{ order.customerEmail }}</span>
                    </div>
                  </td>
                  <td>{{ order.itemsCount }} item(s)</td>
                  <td class="font-semibold">\${{ order.totalAmount.toFixed(2) }}</td>
                  <td>
                    <span class="status-badge" [class]="'badge-' + order.status.toLowerCase()">
                      {{ order.status }}
                    </span>
                  </td>
                  <td>{{ order.createdAt }}</td>
                  <td class="text-right">
                    <button class="btn-icon-sm" title="View Order Details">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
                        <circle cx="12" cy="12" r="3"/>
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
    .text-warning { color: var(--color-warning); }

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

    .customer-cell {
      display: flex;
      flex-direction: column;
    }

    .customer-name {
      color: var(--text-primary);
      font-size: var(--font-size-sm);
    }

    .customer-email {
      font-size: 11px;
      color: var(--text-muted);
    }

    .order-number {
      color: var(--color-primary);
    }

    .status-badge {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      text-transform: uppercase;

      &.badge-delivered {
        background-color: rgba(16, 185, 129, 0.15);
        color: #10b981;
      }
      &.badge-shipped {
        background-color: rgba(6, 182, 212, 0.15);
        color: #06b6d4;
      }
      &.badge-processing {
        background-color: rgba(245, 158, 11, 0.15);
        color: #f59e0b;
      }
      &.badge-pending {
        background-color: rgba(139, 92, 246, 0.15);
        color: #8b5cf6;
      }
      &.badge-returned {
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
export class OrderDashboardComponent {
  searchQuery = '';

  readonly orders = signal<OrderItem[]>([
    { id: 'ORD-901', orderNumber: '#ORD-2026-901', customerName: 'Sophia Montgomery', customerEmail: 'sophia.m@example.com', totalAmount: 429.50, itemsCount: 2, status: 'SHIPPED', createdAt: '10 mins ago' },
    { id: 'ORD-902', orderNumber: '#ORD-2026-902', customerName: 'Lucas Vance', customerEmail: 'lucas.vance@example.com', totalAmount: 119.00, itemsCount: 1, status: 'PROCESSING', createdAt: '28 mins ago' },
    { id: 'ORD-903', orderNumber: '#ORD-2026-903', customerName: 'Amara Okafor', customerEmail: 'amara.o@example.com', totalAmount: 789.90, itemsCount: 4, status: 'DELIVERED', createdAt: '2 hours ago' },
    { id: 'ORD-904', orderNumber: '#ORD-2026-904', customerName: 'Daniel Hernandez', customerEmail: 'daniel.h@example.com', totalAmount: 54.00, itemsCount: 1, status: 'PENDING', createdAt: '3 hours ago' },
    { id: 'ORD-905', orderNumber: '#ORD-2026-905', customerName: 'Chloe Dupont', customerEmail: 'chloe.dupont@example.com', totalAmount: 265.40, itemsCount: 3, status: 'SHIPPED', createdAt: '5 hours ago' }
  ]);

  filteredOrders(): OrderItem[] {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.orders();
    return this.orders().filter(o =>
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q)
    );
  }
}
