import { formatDate } from '@angular/common';
import { UserResponse } from '../../core/models/identity.models';
import { PartySummary } from '../../core/models/party.models';
import { LabelPipe } from '../../shared/pipes/label.pipe';
import { WorkflowInstanceSummary } from '../workflow/models/workflow.models';

/** Something a person has to look at, with the page that deals with it. */
export interface ActionItem {
  key: string;
  area: 'user' | 'party' | 'run';
  name: string;
  organization: boolean;
  reason: string;
  status: string;
  statusLabel: string;
  route: string[];
  queryParams?: Record<string, string>;
}

/** Five wrong passwords lock an account, so three is worth a look. */
const FAILED_SIGN_INS_TO_FLAG = 3;
const label = (code: string) => new LabelPipe().transform(code);

export function userActions(users: UserResponse[], now = new Date()): ActionItem[] {
  return users.flatMap((user) => {
    const item = { key: user.referenceId, area: 'user' as const, name: user.username, organization: false, route: ['/admin/users', user.referenceId] };
    if (user.lockedUntil && new Date(user.lockedUntil) > now) {
      const until = formatDate(user.lockedUntil, 'd MMM, HH:mm', 'en-US');
      return [{ ...item, reason: `Too many wrong passwords, blocked until ${until}`, status: 'LOCKED', statusLabel: 'Locked' }];
    }
    if (user.statusCode === 'LOCKED') return [{ ...item, reason: 'Cannot sign in until unlocked', status: 'LOCKED', statusLabel: 'Locked' }];
    if (user.statusCode === 'SUSPENDED') return [{ ...item, reason: 'Account is suspended', status: 'SUSPENDED', statusLabel: 'Suspended' }];
    if (user.failedLoginCount >= FAILED_SIGN_INS_TO_FLAG) {
      return [{ ...item, reason: `${user.failedLoginCount} wrong passwords since the last sign-in`, status: 'WARNING', statusLabel: 'Check' }];
    }
    return [];
  });
}

export function partyActions(parties: PartySummary[]): ActionItem[] {
  const reasons: Record<string, [string, string, string]> = {
    KYC_PENDING: ['Verification needs a decision', 'PENDING', 'Verify'],
    DRAFT: ['Registration was started but not finished', 'DRAFT', 'Draft'],
    SUSPENDED: ['Cannot trade while suspended', 'SUSPENDED', 'Suspended'],
  };
  return parties.flatMap((party) => {
    const found = reasons[party.statusCode];
    if (!found) return [];
    const [reason, status, statusLabel] = found;
    return [{ key: party.referenceId, area: 'party' as const, name: party.displayName, organization: party.typeCode === 'ENTITY', reason, status, statusLabel, route: ['/party/people', party.referenceId] }];
  });
}

export function runActions(runs: WorkflowInstanceSummary[]): ActionItem[] {
  return runs.map((run) => {
    const failed = run.statusCode === 'FAILED';
    return {
      key: run.referenceId,
      area: 'run' as const,
      name: label(run.workflowCode),
      organization: true,
      reason: `${failed ? 'Failed at' : 'Paused at'} ${label(run.currentState).toLowerCase()} for ${run.businessReferenceId}`,
      status: failed ? 'FAILED' : 'WARNING',
      statusLabel: failed ? 'Failed' : 'Paused',
      route: ['/workflow/instances'],
      queryParams: { instance: run.referenceId },
    };
  });
}
