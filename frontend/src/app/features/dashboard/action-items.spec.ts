import { describe, expect, it } from 'vitest';
import { UserResponse } from '../../core/models/identity.models';
import { PartySummary } from '../../core/models/party.models';
import { partyActions, userActions } from './action-items';

const user = (over: Partial<UserResponse>) => ({ referenceId: 'U1', username: 'alice.partner', statusCode: 'ACTIVE', failedLoginCount: 0, ...over }) as UserResponse;

describe('dashboard action items', () => {
  it('leaves healthy users out and flags the ones that need a person', () => {
    expect(userActions([user({})])).toEqual([]);
    expect(userActions([user({ failedLoginCount: 3 })])[0].reason).toContain('3 wrong passwords');
    expect(userActions([user({ statusCode: 'SUSPENDED' })])[0].statusLabel).toBe('Suspended');
  });

  it('treats a temporary lock as over once its time has passed', () => {
    const now = new Date('2026-01-02T00:00:00Z');
    expect(userActions([user({ lockedUntil: '2026-01-03T00:00:00Z' })], now)).toHaveLength(1);
    expect(userActions([user({ lockedUntil: '2026-01-01T00:00:00Z' })], now)).toEqual([]);
  });

  it('lists only parties whose status needs a decision', () => {
    const party = (statusCode: string) => ({ referenceId: statusCode, displayName: 'X', typeCode: 'ENTITY', statusCode }) as PartySummary;
    expect(partyActions([party('ACTIVE'), party('DRAFT'), party('KYC_PENDING')]).map((i) => i.key)).toEqual(['DRAFT', 'KYC_PENDING']);
  });
});
