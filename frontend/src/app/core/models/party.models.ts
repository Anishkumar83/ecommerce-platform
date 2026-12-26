/**
 * Party Service Domain Models and DTOs
 */

export type PartyType = 'PERSON' | 'ENTITY';
export type PartyRoleType = 'PLATFORM' | 'CUSTOMER' | 'PARTNER' | 'CREATOR' | 'INFLUENCER' | 'SELLER';
export type PartyStatus = 'DRAFT' | 'KYC_PENDING' | 'VERIFIED' | 'ACTIVE' | 'SUSPENDED' | 'TERMINATED';
export type ActiveCode = 'ACTV' | 'INACTV';
export type KycStatus = 'PENDING' | 'VERIFIED' | 'SKIPPED' | 'REJECTED';
export type PartyUserRelation = 'OWNER' | 'ADMIN' | 'MEMBER' | 'CONTACT';
export type AddressType = 'RESIDENTIAL' | 'BUSINESS' | 'BILLING' | 'SHIPPING' | 'REGISTERED';
export type ContactType = 'EMAIL' | 'MOBILE' | 'PHONE';

export interface PartyRole {
  referenceId: string;
  partyReferenceId?: string;
  roleCode: PartyRoleType;
  statusCode: string;
  activeCode: ActiveCode;
  createdAt: string;
  updatedAt: string;
}

export interface PartyUser {
  referenceId: string;
  partyReferenceId?: string;
  userId: number;
  userReferenceId: string;
  username?: string;
  userEmail?: string;
  relationCode: PartyUserRelation;
  statusCode: string;
  activeCode: ActiveCode;
  createdAt: string;
  updatedAt: string;
}

export interface PartyAddress {
  referenceId: string;
  partyReferenceId?: string;
  addressType: AddressType;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postalCode: string;
  countryCode: string;
  isPrimary: boolean;
  statusCode: string;
  activeCode: ActiveCode;
  createdAt: string;
  updatedAt: string;
}

export interface PartyContact {
  referenceId: string;
  partyReferenceId?: string;
  contactType: ContactType;
  contactValue: string;
  isPrimary: boolean;
  isVerified: boolean;
  statusCode: string;
  activeCode: ActiveCode;
  createdAt: string;
  updatedAt: string;
}

export interface PartyRelation {
  referenceId: string;
  fromPartyReferenceId: string;
  fromPartyName?: string;
  fromRoleCode: string;
  toPartyReferenceId: string;
  toPartyName?: string;
  toRoleCode: string;
  relationCode: string;
  effectiveFrom: string;
  effectiveTo?: string;
  metadata?: string;
  statusCode: string;
  activeCode: ActiveCode;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface PartyAudit {
  referenceId: string;
  partyReferenceId?: string;
  eventType: string;
  eventName: string;
  entityType: string;
  entityId: string;
  actor: string;
  source: string;
  correlationId?: string;
  executionId?: string;
  oldData?: string;
  newData?: string;
  changedFields?: string;
  createdAt: string;
}

export interface Party {
  referenceId: string;
  typeCode: PartyType;
  displayName: string;
  legalName?: string;
  statusCode: PartyStatus;
  activeCode: ActiveCode;
  kycStatus: KycStatus;
  workflowStep: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  roles?: PartyRole[];
  users?: PartyUser[];
  addresses?: PartyAddress[];
  contacts?: PartyContact[];
}

export interface PartySummary {
  referenceId: string;
  typeCode: PartyType;
  displayName: string;
  legalName?: string;
  statusCode: PartyStatus;
  activeCode: ActiveCode;
  kycStatus: KycStatus;
  workflowStep: string;
  roleCodes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PartyStats {
  totalParties: number;
  totalPersons: number;
  totalEntities: number;
  totalActive: number;
  pendingKyc: number;
  draftParties: number;
  roleDistribution: Record<string, number>;
  statusDistribution: Record<string, number>;
  /** The last 30 days, oldest first. */
  dailyGrowth?: { day: string; added: number; total: number }[];
}

export interface PartyWorkflow {
  partyReferenceId: string;
  currentStatus: string;
  currentStep: string;
  kycStatus: string;
  availableActions: string[];
  kycRequired: boolean;
}

// Request Types
export interface CreatePartyRequest {
  typeCode: PartyType;
  displayName: string;
  legalName?: string;
  initialRoles?: string[];
  primaryEmail?: string;
  primaryPhone?: string;
  addressType?: AddressType;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  countryCode?: string;
  userReferenceId?: string;
  userRelationCode?: string;
  autoActivate?: boolean;
}

export interface UpdatePartyRequest {
  referenceId: string;
  displayName: string;
  legalName?: string;
  version: number;
}

export interface PartySearchRequest {
  query?: string;
  typeCode?: string;
  roleCode?: string;
  statusCode?: string;
  activeCode?: string;
  kycStatus?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: string;
  linkedPartyReferenceId?: string;
}

export interface PartyStatusRequest {
  referenceId: string;
  statusCode: string;
  reason?: string;
  version: number;
}

export interface AssignPartyRoleRequest {
  partyReferenceId: string;
  roleCode: string;
}

export interface RevokePartyRoleRequest {
  partyReferenceId: string;
  roleCode: string;
}

export interface AssociatePartyUserRequest {
  partyReferenceId: string;
  userReferenceId: string;
  relationCode: string;
}

export interface UnassociatePartyUserRequest {
  partyReferenceId: string;
  userReferenceId: string;
  relationCode?: string;
}

export interface SavePartyAddressRequest {
  referenceId?: string;
  partyReferenceId: string;
  addressType: AddressType;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postalCode: string;
  countryCode: string;
  isPrimary?: boolean;
}

export interface SavePartyContactRequest {
  referenceId?: string;
  partyReferenceId: string;
  contactType: ContactType;
  contactValue: string;
  isPrimary?: boolean;
  isVerified?: boolean;
}

export interface CreatePartyRelationRequest {
  fromPartyReferenceId: string;
  fromRoleCode: string;
  toPartyReferenceId: string;
  toRoleCode: string;
  relationCode: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  metadata?: string;
}

export interface PartyRelationSearchRequest {
  partyReferenceId?: string;
  roleCode?: string;
  relationCode?: string;
  statusCode?: string;
  activeCode?: string;
  page?: number;
  size?: number;
}

export interface PartyWorkflowActionRequest {
  partyReferenceId: string;
  action: string;
  comments?: string;
  notes?: string;
  nextStep?: string;
  version?: number;
}

// Network Graph Models
export interface NetworkNode {
  referenceId: string;
  displayName: string;
  legalName: string;
  typeCode: PartyType;
  primaryRole: PartyRoleType;
  allRoles: string[];
  statusCode: string;
  kycStatus: string;
  userCount: number;
  incomingRelationCount: number;
  outgoingRelationCount: number;
}

export interface NetworkEdge {
  referenceId: string;
  fromPartyReferenceId: string;
  fromPartyName: string;
  fromRoleCode: string;
  toPartyReferenceId: string;
  toPartyName: string;
  toRoleCode: string;
  relationCode: string;
  statusCode: string;
  effectiveFrom: string;
  effectiveTo?: string;
  metadata?: string;
}

export interface PartyNetworkSearchRequest {
  partyReferenceId?: string;
  roleCode?: string;
  relationCode?: string;
  direction?: 'BOTH' | 'OUTGOING' | 'INCOMING';
  depth?: number;
  statusCode?: string;
}

export interface PartyNetworkSearchResponse {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  totalNodes: number;
  totalEdges: number;
}

export interface PartyNetworkDetailResponse {
  party: Party;
  roles: PartyRole[];
  users: PartyUser[];
  incomingRelations: PartyRelation[];
  outgoingRelations: PartyRelation[];
  directConnectedPartyCount: number;
  totalRelationsCount: number;
}

export interface ValidateNetworkRelationRequest {
  fromPartyReferenceId: string;
  fromRoleCode: string;
  toPartyReferenceId: string;
  toRoleCode: string;
  relationCode: string;
}

export interface ValidateNetworkRelationResponse {
  valid: boolean;
  issues?: string;
  allowedRelations?: string[];
}

export interface OnboardPartyRequest {
  partyName: string;
  partyType: PartyType;
  roleCode: PartyRoleType;
  adminUserReferenceId?: string;
  adminUsername?: string;
  relationWithPlatform?: string;
  parentPartnerReferenceId?: string;
  email?: string;
  phone?: string;
}

