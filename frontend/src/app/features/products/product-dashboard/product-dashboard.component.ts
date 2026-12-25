import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface ProductItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: 'ACTIVE' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'DRAFT';
}

@Component({
  selector: 'app-product-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="breadcrumb">
            <span class="breadcrumb-item">Products</span>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-current">Dashboard</span>
          </div>
          <h1 class="page-title">Products & Catalog Overview</h1>
          <p class="page-subtitle">Manage product merchandising, SKUs, inventory levels and pricing strategies</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" routerLink="/product/categories">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <rect width="7" height="7" x="3" y="3" rx="1"/>
              <rect width="7" height="7" x="14" y="3" rx="1"/>
              <rect width="7" height="7" x="14" y="14" rx="1"/>
              <rect width="7" height="7" x="3" y="14" rx="1"/>
            </svg>
            Categories
          </button>
          <button class="btn btn-secondary" routerLink="/product/inventory">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2Z"/>
            </svg>
            Inventory
          </button>
          <button class="btn btn-primary" routerLink="/product/list">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Add New Product
          </button>
        </div>
      </div>

      <!-- Telemetry Metric Cards -->
      <div class="stats-grid">
        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="m7.5 4.27 9 5.15"/>
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
              <path d="M12 22V12"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Total SKUs</span>
            <span class="metric-value">1,482</span>
            <span class="metric-trend text-positive">↑ 14% this month</span>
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
            <span class="metric-label">Active Listed</span>
            <span class="metric-value">1,390</span>
            <span class="metric-trend text-positive">93.8% in stock</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(239, 68, 68, 0.15); color: #ef4444;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Low Stock Alerts</span>
            <span class="metric-value">28</span>
            <span class="metric-trend text-danger">Requires reorder</span>
          </div>
        </div>

        <div class="metric-card surface-card">
          <div class="metric-icon-wrap" style="background: rgba(59, 130, 246, 0.15); color: #3b82f6;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect width="7" height="7" x="3" y="3" rx="1"/>
              <rect width="7" height="7" x="14" y="3" rx="1"/>
              <rect width="7" height="7" x="14" y="14" rx="1"/>
              <rect width="7" height="7" x="3" y="14" rx="1"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Categories</span>
            <span class="metric-value">46</span>
            <span class="metric-trend text-neutral">Organized taxonomy</span>
          </div>
        </div>
      </div>

      <!-- Main Content Card: Recent Products -->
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
              placeholder="Search products by SKU, name or category..."
              class="search-input"
            />
          </div>
          <div class="toolbar-actions">
            <button class="btn btn-sm btn-secondary" routerLink="/product/list">View All Products</button>
          </div>
        </div>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (item of filteredProducts(); track item.id) {
                <tr>
                  <td>
                    <div class="product-cell">
                      <div class="product-avatar">📦</div>
                      <div>
                        <span class="product-name">{{ item.name }}</span>
                        <span class="product-id">ID: {{ item.id }}</span>
                      </div>
                    </div>
                  </td>
                  <td><code>{{ item.sku }}</code></td>
                  <td>{{ item.category }}</td>
                  <td class="font-semibold">\${{ item.price.toFixed(2) }}</td>
                  <td>
                    <span [class.stock-low]="item.stock < 10">{{ item.stock }} units</span>
                  </td>
                  <td>
                    <span class="status-badge" [class]="'badge-' + item.status.toLowerCase()">
                      {{ item.status }}
                    </span>
                  </td>
                  <td class="text-right">
                    <button class="btn-icon-sm" title="Edit Product">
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

    .product-cell {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .product-avatar {
      font-size: 20px;
      width: 34px;
      height: 34px;
      border-radius: var(--radius-md);
      background-color: var(--bg-inset);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .product-name {
      font-weight: 600;
      color: var(--text-primary);
      display: block;
    }

    .product-id {
      font-size: 10px;
      color: var(--text-muted);
      display: block;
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
      &.badge-low_stock {
        background-color: rgba(245, 158, 11, 0.15);
        color: #f59e0b;
      }
      &.badge-out_of_stock {
        background-color: rgba(239, 68, 68, 0.15);
        color: #ef4444;
      }
      &.badge-draft {
        background-color: rgba(100, 116, 139, 0.15);
        color: #64748b;
      }
    }

    .stock-low {
      color: #ef4444;
      font-weight: 700;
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
export class ProductDashboardComponent {
  searchQuery = '';

  readonly products = signal<ProductItem[]>([
    { id: 'PRD-101', sku: 'SKU-AUR-01', name: 'Aurora Noise Cancelling Headphones', category: 'Audio & Acoustics', price: 249.99, stock: 84, status: 'ACTIVE' },
    { id: 'PRD-102', sku: 'SKU-LUM-02', name: 'Lumina Ergonomic Standing Desk', category: 'Office & Workspace', price: 599.00, stock: 12, status: 'ACTIVE' },
    { id: 'PRD-103', sku: 'SKU-VRT-03', name: 'Vortex Mechanical Gaming Keyboard', category: 'Computer Peripherals', price: 129.50, stock: 4, status: 'LOW_STOCK' },
    { id: 'PRD-104', sku: 'SKU-SOL-04', name: 'Solaris Smart Air Purifier Pro', category: 'Smart Home Appliances', price: 189.99, stock: 0, status: 'OUT_OF_STOCK' },
    { id: 'PRD-105', sku: 'SKU-ZEN-05', name: 'Zenith 4K Ultra-Wide Monitor', category: 'Displays & Video', price: 799.00, stock: 35, status: 'ACTIVE' },
    { id: 'PRD-106', sku: 'SKU-HYD-06', name: 'HydroFlow Insulated Smart Tumbler', category: 'Lifestyle & Accessories', price: 44.95, stock: 110, status: 'ACTIVE' }
  ]);

  filteredProducts(): ProductItem[] {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.products();
    return this.products().filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }
}
