import { PartyStatus } from '../../../core/models/party.models';

export interface CodeOption {
  value: string;
  label: string;
}

export const PARTY_STATUSES: { value: PartyStatus; label: string }[] = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'KYC_PENDING', label: 'Verification pending' },
  { value: 'VERIFIED', label: 'Verified' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'TERMINATED', label: 'Terminated' },
];

/** Roles a person can assign. PLATFORM exists too, but only the system holds it. */
export const PARTY_ROLES: CodeOption[] = [
  { value: 'CUSTOMER', label: 'Customer' },
  { value: 'SELLER', label: 'Seller' },
  { value: 'PARTNER', label: 'Partner' },
  { value: 'CREATOR', label: 'Creator' },
  { value: 'INFLUENCER', label: 'Influencer' },
];

export function statusLabel(code: string | null | undefined): string {
  return PARTY_STATUSES.find((s) => s.value === code)?.label ?? code ?? '';
}

export function typeLabel(code: string | null | undefined): string {
  return code === 'PERSON' ? 'Person' : 'Organization';
}

const KYC_LABELS: Record<string, string> = {
  PENDING: 'Not verified yet',
  VERIFIED: 'Verified',
  SKIPPED: 'Verification skipped',
  REJECTED: 'Verification rejected',
};

export function kycLabel(code: string | null | undefined): string {
  return KYC_LABELS[code ?? ''] ?? code ?? '';
}
