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
  styles: [
    `
      /* A dot and a word. Colour carries state, so categories stay neutral. */
      .status-badge { --tone: var(--status-inactive); display: inline-flex; align-items: center; gap: 7px; font-size: var(--font-size-sm); color: var(--text-primary); white-space: nowrap; }
      .status-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--tone); }
      .status-label { display: inline-block; text-transform: lowercase; }
      .status-label::first-letter { text-transform: uppercase; }
      .status-badge-active, .status-badge-verified { --tone: var(--status-active); }
      .status-badge-locked { --tone: var(--status-locked); }
      .status-badge-suspended { --tone: var(--status-suspended); }
      .status-badge-pending { --tone: var(--status-pending); }
      .status-badge-draft .status-dot, .status-badge-inactive .status-dot, .status-badge-expired .status-dot { background: none; border: 1.5px solid var(--tone); }
      .status-badge-role, .status-badge-partner, .status-badge-creator, .status-badge-entity { padding: 1px 6px; border: 1px solid var(--border-default); border-radius: var(--radius-sm); background: var(--bg-subtle); color: var(--text-secondary); font-size: var(--font-size-xs); }
      :is(.status-badge-role, .status-badge-partner, .status-badge-creator, .status-badge-entity) .status-dot { display: none; }
    `,
  ],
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
      case 'PUBLISHED':
      case 'COMPLETED':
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
      case 'IN_PROGRESS':
      case 'RUNNING':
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
