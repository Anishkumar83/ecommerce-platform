import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { PartyOnboardingComponent } from './party-onboarding.component';
import { PartyService } from '../../../core/services/party.service';
import { WorkflowService } from '../../workflow/services/workflow.service';
import { NotificationService } from '../../../core/services/notification.service';

describe('PartyOnboardingComponent', () => {
  let component: PartyOnboardingComponent;
  let fixture: ComponentFixture<PartyOnboardingComponent>;
  let httpMock: HttpTestingController;

  const mockParties = [
    {
      referenceId: 'PTY-1001',
      typeCode: 'ENTITY',
      displayName: 'Starlight Retailers',
      legalName: 'Starlight Global LLC',
      statusCode: 'DRAFT',
      activeCode: 'ACTV',
      kycStatus: 'PENDING',
      workflowStep: 'INITIATION',
      roleCodes: ['SELLER'],
      createdAt: '2026-03-01T10:00:00Z',
      updatedAt: '2026-03-01T10:00:00Z'
    },
    {
      referenceId: 'PTY-1002',
      typeCode: 'PERSON',
      displayName: 'Alice Johnson',
      statusCode: 'KYC_PENDING',
      activeCode: 'ACTV',
      kycStatus: 'PENDING',
      workflowStep: 'KYC',
      roleCodes: ['CREATOR'],
      createdAt: '2026-03-02T10:00:00Z',
      updatedAt: '2026-03-02T10:00:00Z'
    }
  ];

  const mockWorkflowInstances = [
    {
      id: 1,
      referenceId: 'WFI-PARTNER-001',
      workflowCode: 'PARTNER_ONBOARDING',
      workflowVersion: 1,
      businessReferenceId: 'PTY-1002',
      businessType: 'PARTY',
      currentState: 'BUSINESS_DETAILS',
      statusCode: 'IN_PROGRESS',
      activeCode: 'ACTV',
      startedBy: 'admin',
      startedAt: '2026-03-02T10:05:00Z',
      lastActivityAt: '2026-03-02T10:05:00Z'
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PartyOnboardingComponent],
      providers: [
        PartyService,
        WorkflowService,
        NotificationService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PartyOnboardingComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('should create and load pipeline data correlating parties and workflow instances', () => {
    fixture.detectChanges();

    const partyReq = httpMock.expectOne('/api/v1/party/search');
    expect(partyReq.request.method).toBe('POST');
    partyReq.flush({
      success: true,
      data: {
        items: mockParties,
        total: 2
      }
    });

    const wfReq = httpMock.expectOne('/api/v1/workflow/instances/search');
    expect(wfReq.request.method).toBe('POST');
    wfReq.flush({
      success: true,
      data: {
        items: mockWorkflowInstances,
        totalElements: 1
      }
    });

    expect(component.allItems().length).toBe(2);
    expect(component.totalCount()).toBe(2);

    // PTY-1001 should be in REGISTRATION stage (no instance, DRAFT status)
    const item1 = component.allItems().find(i => i.party.referenceId === 'PTY-1001');
    expect(item1?.stageGroup).toBe('REGISTRATION');
    expect(item1?.instance).toBeNull();

    // PTY-1002 should have workflow instance WFI-PARTNER-001 in VALIDATION stage
    const item2 = component.allItems().find(i => i.party.referenceId === 'PTY-1002');
    expect(item2?.stageGroup).toBe('VALIDATION');
    expect(item2?.instance?.referenceId).toBe('WFI-PARTNER-001');
  });

  it('shows unfinished people a page at a time, and finished ones only when asked', () => {
    fixture.detectChanges();
    const people = Array.from({ length: 12 }, (_, i) => ({ ...mockParties[0], referenceId: `PTY-${i}`, displayName: `Person ${i}`, statusCode: i < 2 ? 'ACTIVE' : 'DRAFT' }));
    httpMock.expectOne('/api/v1/party/search').flush({ success: true, data: { items: people } });
    httpMock.expectOne('/api/v1/workflow/instances/search').flush({ success: true, data: { items: [] } });
    component.pageSize.set(6);

    expect(component.filteredItems().length).toBe(10);
    expect(component.pageItems().length).toBe(6);
    component.page.set(1);
    expect(component.pageItems().length).toBe(4);

    // A taller window leaves one page, so the list must not end up empty.
    component.pageSize.set(12);
    expect(component.pageItems().length).toBe(10);

    component.toggleStage('ACTIVE');
    expect(component.filteredItems().map((i) => i.party.referenceId)).toEqual(['PTY-0', 'PTY-1']);
    component.resetFilters();
    component.searchQuery.set('person 1');
    expect(component.filteredItems().some((i) => i.stageGroup === 'ACTIVE')).toBe(true);
  });

  it('should open task drawer when task drawer action is triggered', () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/v1/party/search').flush({ success: true, data: { items: mockParties } });
    httpMock.expectOne('/api/v1/workflow/instances/search').flush({ success: true, data: { items: mockWorkflowInstances } });

    const itemWithInstance = component.allItems().find(i => i.instance !== null)!;
    component.openTaskDrawer(itemWithInstance);

    expect(component.drawerOpen()).toBe(true);
    expect(component.activeInstanceId()).toBe('WFI-PARTNER-001');

    component.closeDrawer();
    expect(component.drawerOpen()).toBe(false);
    expect(component.activeInstanceId()).toBe('');
  });

  it('should start workflow instance for party without active instance', () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/v1/party/search').flush({ success: true, data: { items: mockParties } });
    httpMock.expectOne('/api/v1/workflow/instances/search').flush({ success: true, data: { items: mockWorkflowInstances } });

    const itemWithoutInstance = component.allItems().find(i => i.party.referenceId === 'PTY-1001')!;
    component.startWorkflowForParty(itemWithoutInstance);

    const startReq = httpMock.expectOne('/api/v1/workflow/instances/start');
    expect(startReq.request.method).toBe('POST');
    expect(startReq.request.body.workflowCode).toBe('PARTNER_ONBOARDING');
    expect(startReq.request.body.businessReferenceId).toBe('PTY-1001');

    startReq.flush({
      success: true,
      data: {
        id: 2,
        referenceId: 'WFI-PARTNER-002',
        workflowCode: 'PARTNER_ONBOARDING',
        workflowVersion: 1,
        businessReferenceId: 'PTY-1001',
        businessType: 'PARTY',
        currentState: 'START',
        statusCode: 'IN_PROGRESS'
      }
    });

    expect(component.drawerOpen()).toBe(true);
    expect(component.activeInstanceId()).toBe('WFI-PARTNER-002');

    // Should refresh pipeline
    httpMock.expectOne('/api/v1/party/search').flush({ success: true, data: { items: mockParties } });
    httpMock.expectOne('/api/v1/workflow/instances/search').flush({ success: true, data: { items: [] } });
  });

  it('lets party status decide who is finished, and ignores runs that ended', () => {
    fixture.detectChanges();
    const parties = [
      { ...mockParties[0], referenceId: 'ACTIVE-WITH-RUN', statusCode: 'ACTIVE' },
      { ...mockParties[0], referenceId: 'DRAFT-RUN-ENDED', statusCode: 'DRAFT' },
      { ...mockParties[0], referenceId: 'FAILED-RUN', statusCode: 'KYC_PENDING' },
    ];
    const run = (businessReferenceId: string, statusCode: string, currentState: string) => ({ ...mockWorkflowInstances[0], businessReferenceId, statusCode, currentState });
    httpMock.expectOne('/api/v1/party/search').flush({ success: true, data: { items: parties } });
    httpMock.expectOne('/api/v1/workflow/instances/search').flush({
      success: true,
      data: { items: [run('ACTIVE-WITH-RUN', 'IN_PROGRESS', 'BASIC_DETAILS'), run('DRAFT-RUN-ENDED', 'COMPLETED', 'END_SUCCESS'), run('FAILED-RUN', 'FAILED', 'VALIDATE_PARTNER')] },
    });

    const find = (ref: string) => component.allItems().find((i) => i.party.referenceId === ref)!;
    expect(find('ACTIVE-WITH-RUN').stageGroup).toBe('ACTIVE');
    expect(find('DRAFT-RUN-ENDED').stageGroup).toBe('REGISTRATION');
    expect(component.nextAction(find('DRAFT-RUN-ENDED'))).toBe('Start onboarding');
    expect(find('FAILED-RUN').stopped).toBe('FAILED');

    component.focus.set('STOPPED');
    expect(component.filteredItems().map((i) => i.party.referenceId)).toEqual(['FAILED-RUN']);
  });
});
