import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, map, catchError } from 'rxjs';
import { AuthService } from './auth.service';
import { ApiResponse, PageDto } from '../models/api-response.model';
import {
  Party,
  PartySummary,
  PartyStats,
  PartyRole,
  PartyUser,
  PartyAddress,
  PartyContact,
  PartyRelation,
  PartyWorkflow,
  PartyAudit,
  CreatePartyRequest,
  UpdatePartyRequest,
  PartySearchRequest,
  PartyStatusRequest,
  AssignPartyRoleRequest,
  RevokePartyRoleRequest,
  AssociatePartyUserRequest,
  UnassociatePartyUserRequest,
  SavePartyAddressRequest,
  SavePartyContactRequest,
  CreatePartyRelationRequest,
  PartyRelationSearchRequest,
  PartyWorkflowActionRequest,
  PartyNetworkSearchRequest,
  PartyNetworkSearchResponse,
  PartyNetworkDetailResponse,
  ValidateNetworkRelationRequest,
  ValidateNetworkRelationResponse,
  OnboardPartyRequest
} from '../models/party.models';

@Injectable({
  providedIn: 'root'
})
export class PartyService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly baseUrl = '/api/v1/party';

  readonly currentUserPartyRef = signal<string | null>(null);

  isPlatformAdmin(): boolean {
    const roles = typeof this.authService.userRoles === 'function'
      ? this.authService.userRoles()
      : (this.authService.currentUser()?.roles || []);
    const adminRoles = ['PLATFORM_ADMIN', 'PLATFORM_OPERATOR', 'IAM_ADMIN', 'PARTY_ADMIN', 'ADMIN'];
    return roles.some(r => adminRoles.includes(r) || adminRoles.includes(r.replace('ROLE_', '')));
  }

  getCurrentUserPartyReferenceId(): Observable<string | null> {
    const cached = this.currentUserPartyRef();
    if (cached) {
      return of(cached);
    }

    // 1. Check active persona
    const persona = typeof this.authService.activePersona === 'function' ? this.authService.activePersona() : null;
    if (persona?.partyReferenceId) {
      this.currentUserPartyRef.set(persona.partyReferenceId);
      return of(persona.partyReferenceId);
    }

    // 2. Check currentUser
    const user = this.authService.currentUser ? this.authService.currentUser() : null;
    if (user?.partyReferenceId) {
      this.currentUserPartyRef.set(user.partyReferenceId);
      return of(user.partyReferenceId);
    }

    // 3. Fallback map for known demo usernames
    const username = user?.username?.toLowerCase() || '';
    const knownMappings: Record<string, string> = {
      'admin': 'PTY-PLATFORM-001',
      'platform.admin': 'PTY-PLATFORM-001',
      'sarah chen': 'PTY-PLATFORM-001',
      'elena rostova': 'PTY-PLATFORM-001',
      'alice.partner': 'PTY-PARTNER-001',
      'bob.partner': 'PTY-PARTNER-001',
      'beta.admin': 'PTY-PARTNER-002',
      'charlie.seller': 'PTY-SELLER-001',
      'david.seller': 'PTY-SELLER-001',
      'emma.creator': 'PTY-CREATOR-001',
      'grace.influencer': 'PTY-INFLUENCER-001',
      'customer.one': 'PTY-CUSTOMER-001'
    };

    if (knownMappings[username]) {
      const ref = knownMappings[username];
      this.currentUserPartyRef.set(ref);
      return of(ref);
    }

    // 4. Role-based fallback
    const roles = user?.roles || [];
    if (roles.includes('PARTNER_ADMIN') || roles.includes('PARTNER_OPERATOR')) {
      this.currentUserPartyRef.set('PTY-PARTNER-001');
      return of('PTY-PARTNER-001');
    }
    if (roles.includes('SELLER_ADMIN') || roles.includes('SELLER_OPERATOR')) {
      this.currentUserPartyRef.set('PTY-SELLER-001');
      return of('PTY-SELLER-001');
    }
    if (roles.includes('CREATOR_ADMIN')) {
      this.currentUserPartyRef.set('PTY-CREATOR-001');
      return of('PTY-CREATOR-001');
    }
    if (roles.includes('INFLUENCER_ADMIN')) {
      this.currentUserPartyRef.set('PTY-INFLUENCER-001');
      return of('PTY-INFLUENCER-001');
    }
    if (roles.includes('CUSTOMER')) {
      this.currentUserPartyRef.set('PTY-CUSTOMER-001');
      return of('PTY-CUSTOMER-001');
    }

    // 5. Query backend if user referenceId is available
    if (user?.referenceId) {
      return this.searchPartyUsers({ userReferenceId: user.referenceId, page: 0, size: 1 }).pipe(
        map(res => {
          const items = res.data?.items || (res.data as any)?.content || [];
          const found = items[0]?.partyReferenceId || null;
          if (found) {
            this.currentUserPartyRef.set(found);
          }
          return found;
        }),
        catchError(() => of(null))
      );
    }

    return of(null);
  }

  // Core Party APIs (100% POST-Only)
  createParty(request: CreatePartyRequest): Observable<ApiResponse<Party>> {
    return this.http.post<ApiResponse<Party>>(`${this.baseUrl}/create`, request);
  }

  updateParty(request: UpdatePartyRequest): Observable<ApiResponse<Party>> {
    return this.http.post<ApiResponse<Party>>(`${this.baseUrl}/update`, request);
  }

  updateStatus(request: PartyStatusRequest): Observable<ApiResponse<Party>> {
    return this.http.post<ApiResponse<Party>>(`${this.baseUrl}/status`, request);
  }

  getPartyDetail(referenceId: string): Observable<ApiResponse<Party>> {
    return this.http.post<ApiResponse<Party>>(`${this.baseUrl}/detail`, { referenceId });
  }

  searchParties(request: PartySearchRequest): Observable<ApiResponse<PageDto<PartySummary>>> {
    return this.http.post<ApiResponse<PageDto<PartySummary>>>(`${this.baseUrl}/search`, request);
  }

  getPartyStats(): Observable<ApiResponse<PartyStats>> {
    return this.http.post<ApiResponse<PartyStats>>(`${this.baseUrl}/stats`, {});
  }

  // Role APIs
  assignRole(request: AssignPartyRoleRequest): Observable<ApiResponse<PartyRole>> {
    return this.http.post<ApiResponse<PartyRole>>(`${this.baseUrl}/role/assign`, request);
  }

  revokeRole(request: RevokePartyRoleRequest): Observable<ApiResponse<PartyRole>> {
    return this.http.post<ApiResponse<PartyRole>>(`${this.baseUrl}/role/revoke`, request);
  }

  getRoles(partyReferenceId: string): Observable<ApiResponse<PartyRole[]>> {
    return this.http.post<ApiResponse<PartyRole[]>>(`${this.baseUrl}/role/list`, { partyReferenceId });
  }

  // User Association APIs
  associateUser(request: AssociatePartyUserRequest): Observable<ApiResponse<PartyUser>> {
    return this.http.post<ApiResponse<PartyUser>>(`${this.baseUrl}/user/associate`, request);
  }

  unassociateUser(request: UnassociatePartyUserRequest): Observable<ApiResponse<PartyUser>> {
    return this.http.post<ApiResponse<PartyUser>>(`${this.baseUrl}/user/unassociate`, request);
  }

  searchPartyUsers(request: any): Observable<ApiResponse<PageDto<PartyUser>>> {
    return this.http.post<ApiResponse<PageDto<PartyUser>>>(`${this.baseUrl}/user/search`, request);
  }

  // Address APIs
  saveAddress(request: SavePartyAddressRequest): Observable<ApiResponse<PartyAddress>> {
    return this.http.post<ApiResponse<PartyAddress>>(`${this.baseUrl}/address/save`, request);
  }

  deleteAddress(referenceId: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.baseUrl}/address/delete`, { referenceId });
  }

  searchAddresses(request: any): Observable<ApiResponse<PageDto<PartyAddress>>> {
    return this.http.post<ApiResponse<PageDto<PartyAddress>>>(`${this.baseUrl}/address/search`, request);
  }

  // Contact APIs
  saveContact(request: SavePartyContactRequest): Observable<ApiResponse<PartyContact>> {
    return this.http.post<ApiResponse<PartyContact>>(`${this.baseUrl}/contact/save`, request);
  }

  deleteContact(referenceId: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.baseUrl}/contact/delete`, { referenceId });
  }

  searchContacts(request: any): Observable<ApiResponse<PageDto<PartyContact>>> {
    return this.http.post<ApiResponse<PageDto<PartyContact>>>(`${this.baseUrl}/contact/search`, request);
  }

  // Relationship APIs
  createRelation(request: CreatePartyRelationRequest): Observable<ApiResponse<PartyRelation>> {
    return this.http.post<ApiResponse<PartyRelation>>(`${this.baseUrl}/relation/create`, request);
  }

  updateRelationStatus(referenceId: string, statusCode: string, version: number): Observable<ApiResponse<PartyRelation>> {
    return this.http.post<ApiResponse<PartyRelation>>(`${this.baseUrl}/relation/status`, { referenceId, statusCode, version });
  }

  getRelationDetail(referenceId: string): Observable<ApiResponse<PartyRelation>> {
    return this.http.post<ApiResponse<PartyRelation>>(`${this.baseUrl}/relation/detail`, { referenceId });
  }

  searchRelations(request: PartyRelationSearchRequest): Observable<ApiResponse<PageDto<PartyRelation>>> {
    return this.http.post<ApiResponse<PageDto<PartyRelation>>>(`${this.baseUrl}/relation/search`, request);
  }

  validateRelation(request: any): Observable<ApiResponse<{ valid: boolean; issues: string }>> {
    return this.http.post<ApiResponse<{ valid: boolean; issues: string }>>(`${this.baseUrl}/relation/validate`, request);
  }

  // Workflow APIs
  processWorkflowAction(request: PartyWorkflowActionRequest): Observable<ApiResponse<PartyWorkflow>> {
    return this.http.post<ApiResponse<PartyWorkflow>>(`${this.baseUrl}/workflow/action`, request);
  }

  getWorkflowStatus(referenceId: string): Observable<ApiResponse<PartyWorkflow>> {
    return this.http.post<ApiResponse<PartyWorkflow>>(`${this.baseUrl}/workflow/status`, { referenceId });
  }

  // Network Topology APIs
  searchNetwork(request?: PartyNetworkSearchRequest): Observable<ApiResponse<PartyNetworkSearchResponse>> {
    return this.http.post<ApiResponse<PartyNetworkSearchResponse>>(`${this.baseUrl}/network/search`, request || {});
  }

  getNetworkDetail(partyReferenceId: string): Observable<ApiResponse<PartyNetworkDetailResponse>> {
    return this.http.post<ApiResponse<PartyNetworkDetailResponse>>(`${this.baseUrl}/network/detail`, { partyReferenceId });
  }

  validateNetworkRelation(request: ValidateNetworkRelationRequest): Observable<ApiResponse<ValidateNetworkRelationResponse>> {
    return this.http.post<ApiResponse<ValidateNetworkRelationResponse>>(`${this.baseUrl}/network/validate`, request);
  }

  onboardParty(request: OnboardPartyRequest): Observable<ApiResponse<Party>> {
    return this.http.post<ApiResponse<Party>>(`${this.baseUrl}/onboard`, request);
  }

  // Audit APIs
  searchAudit(request: any): Observable<ApiResponse<PageDto<PartyAudit>>> {
    return this.http.post<ApiResponse<PageDto<PartyAudit>>>(`${this.baseUrl}/audit/search`, request);
  }
}

