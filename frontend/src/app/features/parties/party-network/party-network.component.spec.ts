import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { PartyNetworkComponent } from './party-network.component';
import { PartyService } from '../../../core/services/party.service';

describe('PartyNetworkComponent', () => {
  let component: PartyNetworkComponent;
  let fixture: ComponentFixture<PartyNetworkComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PartyNetworkComponent],
      providers: [
        PartyService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PartyNetworkComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create and load initial topology graph from /api/v1/party/network/search', () => {
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/v1/party/network/search');
    expect(req.request.method).toBe('POST');

    req.flush({
      success: true,
      data: {
        nodes: [
          {
            referenceId: 'PTY-PLATFORM-001',
            displayName: 'E-Commerce Platform',
            legalName: 'E-Commerce Global Platform Inc.',
            typeCode: 'ENTITY',
            primaryRole: 'PLATFORM',
            allRoles: ['PLATFORM'],
            statusCode: 'ACTIVE',
            kycStatus: 'VERIFIED',
            userCount: 1,
            incomingRelationCount: 0,
            outgoingRelationCount: 2
          },
          {
            referenceId: 'PTY-PARTNER-001',
            displayName: 'Partner Alpha',
            legalName: 'Alpha Global Distribution LLC',
            typeCode: 'ENTITY',
            primaryRole: 'PARTNER',
            allRoles: ['PARTNER'],
            statusCode: 'ACTIVE',
            kycStatus: 'VERIFIED',
            userCount: 2,
            incomingRelationCount: 1,
            outgoingRelationCount: 1
          }
        ],
        edges: [
          {
            referenceId: 'REL-001',
            fromPartyReferenceId: 'PTY-PLATFORM-001',
            fromPartyName: 'E-Commerce Platform',
            fromRoleCode: 'PLATFORM',
            toPartyReferenceId: 'PTY-PARTNER-001',
            toPartyName: 'Partner Alpha',
            toRoleCode: 'PARTNER',
            relationCode: 'MANAGES',
            statusCode: 'ACTIVE',
            effectiveFrom: '2026-09-26T00:00:00Z'
          }
        ],
        totalNodes: 2,
        totalEdges: 1
      }
    });

    expect(component.nodes().length).toBe(2);
    expect(component.edges().length).toBe(1);
    expect(component.partnerCount()).toBe(1);
  });

  it('should run pre-flight dry-run validation against /api/v1/party/network/validate', () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/v1/party/network/search').flush({ success: true, data: { nodes: [], edges: [] } });

    component.newFromRef = 'PTY-PLATFORM-001';
    component.newFromRole = 'PLATFORM';
    component.newToRef = 'PTY-PARTNER-001';
    component.newToRole = 'PARTNER';
    component.newRelationCode = 'MANAGES';

    component.runValidationCheck();

    const valReq = httpMock.expectOne('/api/v1/party/network/validate');
    expect(valReq.request.method).toBe('POST');
    expect(valReq.request.body.relationCode).toBe('MANAGES');

    valReq.flush({
      success: true,
      data: {
        valid: true,
        issues: null,
        allowedRelations: ['MANAGES', 'ONBOARDS']
      }
    });

    expect(component.isValidRelation()).toBe(true);
    expect(component.validationFeedback()).toContain('Validation passed');
  });

  it('should reject self-relationships without calling backend', () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/v1/party/network/search').flush({ success: true, data: { nodes: [], edges: [] } });

    component.newFromRef = 'PTY-SELLER-001';
    component.newToRef = 'PTY-SELLER-001';

    component.runValidationCheck();

    expect(component.isValidRelation()).toBe(false);
    expect(component.validationFeedback()).toContain('Self-relationships are prohibited');
  });

  it('should scope topology graph to own organization and depth 1 for non-admin partner', () => {
    const partyService = TestBed.inject(PartyService);
    partyService.currentUserPartyRef.set('PTY-PARTNER-001');

    fixture.detectChanges();

    const req = httpMock.expectOne('/api/v1/party/network/search');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.partyReferenceId).toBe('PTY-PARTNER-001');
    expect(req.request.body.depth).toBe(1);

    req.flush({
      success: true,
      data: {
        nodes: [
          { referenceId: 'PTY-PARTNER-001', displayName: 'Partner Alpha', primaryRole: 'PARTNER' },
          { referenceId: 'PTY-SELLER-001', displayName: 'Seller Alpha', primaryRole: 'SELLER' },
          { referenceId: 'PTY-SELLER-002', displayName: 'Unrelated Seller', primaryRole: 'SELLER' }
        ],
        edges: [
          {
            referenceId: 'REL-001',
            fromPartyReferenceId: 'PTY-PARTNER-001',
            toPartyReferenceId: 'PTY-SELLER-001',
            relationCode: 'REPRESENTS',
            statusCode: 'ACTIVE'
          }
        ]
      }
    });

    // PTY-SELLER-002 is not directly connected to PTY-PARTNER-001 and should be filtered out by defense-in-depth
    expect(component.nodes().length).toBe(2);
    expect(component.nodes().map(n => n.referenceId)).toEqual(['PTY-PARTNER-001', 'PTY-SELLER-001']);
    expect(component.edges().length).toBe(1);
  });
});
