import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-badge" [ngClass]="badgeClass()">
      <span class="status-dot"></span>
      <span class="status-label">{{ label() }}</span>
    </span>
  `,
  styles: [`
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: var(--radius-full);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      line-height: 1.25;
      border: 1px solid transparent;
      user-select: none;
      white-space: nowrap;
      transition: all var(--transition-fast);
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
    }

    /* Active */
    .status-badge-active {
      background-color: var(--status-active-bg);
      color: var(--status-active);
      border-color: var(--status-active-border);
      .status-dot {
        background-color: var(--status-active);
        box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
        animation: pulseRadar 2.2s cubic-bezier(0.24, 0, 0.38, 1) infinite;
      }
    }

    /* Inactive */
    .status-badge-inactive {
      background-color: var(--status-inactive-bg);
      color: var(--status-inactive);
      border-color: var(--status-inactive-border);
      .status-dot { background-color: var(--status-inactive); }
    }

    /* Locked / Danger */
    .status-badge-locked {
      background-color: var(--status-locked-bg);
      color: var(--status-locked);
      border-color: var(--status-locked-border);
      .status-dot { background-color: var(--status-locked); }
    }

    /* Suspended / Warning */
    .status-badge-suspended {
      background-color: var(--status-suspended-bg);
      color: var(--status-suspended);
      border-color: var(--status-suspended-border);
      .status-dot { background-color: var(--status-suspended); }
    }

    /* Pending / Info */
    .status-badge-pending {
      background-color: var(--status-pending-bg);
      color: var(--status-pending);
      border-color: var(--status-pending-border);
      .status-dot {
        background-color: var(--status-pending);
        box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.6);
        animation: pulseRadar 2.2s cubic-bezier(0.24, 0, 0.38, 1) infinite;
      }
    }

    /* Expired */
    .status-badge-expired {
      background-color: var(--status-expired-bg);
      color: var(--status-expired);
      border-color: var(--status-expired-border);
      .status-dot { background-color: var(--status-expired); }
    }
    /* Verified */
    .status-badge-verified {
      background-color: rgba(16, 185, 129, 0.12);
      color: #059669;
      border-color: rgba(16, 185, 129, 0.3);
      .status-dot { background-color: #10b981; }
    }

    /* Draft */
    .status-badge-draft {
      background-color: rgba(148, 163, 184, 0.12);
      color: #64748b;
      border-color: rgba(148, 163, 184, 0.25);
      .status-dot { background-color: #94a3b8; }
    }

    /* Role Badges */
    .status-badge-role {
      background-color: rgba(99, 102, 241, 0.1);
      color: #6366f1;
      border-color: rgba(99, 102, 241, 0.25);
      .status-dot { background-color: #6366f1; }
    }

    .status-badge-partner {
      background-color: rgba(99, 102, 241, 0.1);
      color: #4f46e5;
      border-color: rgba(99, 102, 241, 0.25);
      .status-dot { background-color: #6366f1; }
    }

    .status-badge-creator {
      background-color: rgba(168, 85, 247, 0.1);
      color: #9333ea;
      border-color: rgba(168, 85, 247, 0.25);
      .status-dot { background-color: #a855f7; }
    }

    .status-badge-entity {
      background-color: rgba(245, 158, 11, 0.1);
      color: #d97706;
      border-color: rgba(245, 158, 11, 0.25);
      .status-dot { background-color: #f59e0b; }
    }
  `]
})
export class StatusBadgeComponent {
  readonly status = input<string>('ACTIVE');
  readonly customLabel = input<string | null>(null);

  readonly label = computed(() => {
    if (this.customLabel()) return this.customLabel()!;
    return this.status()?.replace(/_/g, ' ') || 'UNKNOWN';
  });

  readonly badgeClass = computed(() => {
    const s = (this.status() || '').toUpperCase();
    switch (s) {
      case 'ACTIVE':
      case 'ACTV':
      case 'ENABLED':
      case 'SUCCESS':
      case 'TRUE':
        return 'status-badge-active';
      case 'VERIFIED':
        return 'status-badge-verified';
      case 'DRAFT':
        return 'status-badge-draft';
      case 'INACTIVE':
      case 'INACTV':
      case 'DISABLED':
      case 'FALSE':
        return 'status-badge-inactive';
      case 'LOCKED':
      case 'TERMINATED':
      case 'FAILED':
      case 'FAILURE':
      case 'REVOKED':
      case 'REJECTED':
        return 'status-badge-locked';
      case 'SUSPENDED':
      case 'WARNING':
        return 'status-badge-suspended';
      case 'PENDING':
      case 'KYC_PENDING':
      case 'PROCESSING':
        return 'status-badge-pending';
      case 'EXPIRED':
        return 'status-badge-expired';
      case 'PARTNER':
      case 'SELLER':
        return 'status-badge-partner';
      case 'CREATOR':
      case 'INFLUENCER':
        return 'status-badge-creator';
      case 'ENTITY':
        return 'status-badge-entity';
      case 'CUSTOMER':
      case 'PERSON':
      case 'OWNER':
      case 'ADMIN':
      case 'MEMBER':
        return 'status-badge-role';
      default:
        return 'status-badge-inactive';
    }
  });
}
