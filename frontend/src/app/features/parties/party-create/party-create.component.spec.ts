import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PartyCreateComponent } from './party-create.component';
import { PartyService } from '../../../core/services/party.service';
import { WorkflowService } from '../../workflow/services/workflow.service';
import { NotificationService } from '../../../core/services/notification.service';
import { WorkflowInstanceDetail } from '../../workflow/models/workflow.models';

describe('PartyCreateComponent', () => {
  let component: PartyCreateComponent;
  let fixture: ComponentFixture<PartyCreateComponent>;
  let router: Router;
  let workflowService: WorkflowService;
  let partyService: PartyService;
  let notificationService: NotificationService;

  const mockInstance: WorkflowInstanceDetail = {
    id: 1,
    referenceId: 'WINST-TEST-001',
    workflowCode: 'PARTNER_ONBOARDING',
    workflowVersion: 1,
    businessReferenceId: 'PTY-ONB-1001',
    businessType: 'PARTY',
    currentState: 'BASIC_DETAILS',
    statusCode: 'IN_PROGRESS',
    activeCode: 'ACTV',
    startedBy: 'admin',
    startedAt: '2026-03-01T10:00:00Z',
    lastActivityAt: '2026-03-01T10:00:00Z',
    version: 1,
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
    currentStateConfig: {
      stateCode: 'BASIC_DETAILS',
      stateName: 'Basic Details',
      stateType: 'INPUT',
      category: 'IDENTIFICATION',
      description: 'Enter partner legal and contact information',
      fields: [
        { fieldCode: 'partnerName', fieldName: 'Partner Legal Name', fieldType: 'TEXT', required: true },
        { fieldCode: 'contactEmail', fieldName: 'Primary Contact Email', fieldType: 'EMAIL', required: true }
      ]
    },
    currentStateData: {
      partnerName: 'Acme Global Supplies',
      contactEmail: 'contact@acmeglobal.com',
      country: 'US',
      businessType: 'PRIVATE_LIMITED'
    },
    availableActions: [
      { actionCode: 'SUBMIT_BASIC', actionName: 'Continue to Business Details', actionType: 'PRIMARY' }
    ]
  };

  const businessStep: WorkflowInstanceDetail = {
    ...mockInstance,
    currentState: 'BUSINESS_DETAILS',
    currentStateData: {}
  };

  const mockParty = {
    referenceId: 'PTY-REAL-1',
    displayName: 'Acme Global Supplies',
    legalName: 'Acme Global Supplies',
    typeCode: 'ENTITY',
    statusCode: 'DRAFT',
    version: 0,
    contacts: [
      { referenceId: 'C1', contactType: 'EMAIL', contactValue: 'contact@acmeglobal.com', isPrimary: true, activeCode: 'ACTV' }
    ]
  };

  const submitFirstStep = () => {
    component.onFormDataChange({ partnerName: 'Acme Global Supplies', contactEmail: 'contact@acmeglobal.com' });
    fixture.detectChanges();
    component.submitFirstStep();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PartyCreateComponent],
      providers: [
        PartyService,
        WorkflowService,
        NotificationService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    workflowService = TestBed.inject(WorkflowService);
    partyService = TestBed.inject(PartyService);
    notificationService = TestBed.inject(NotificationService);

    vi.spyOn(workflowService, 'getVersions').mockReturnValue(
      of([
        { referenceId: 'WDEF-DRAFT', statusCode: 'DRAFT' },
        { referenceId: 'WDEF-LIVE', statusCode: 'PUBLISHED' }
      ] as any)
    );
    vi.spyOn(workflowService, 'getDefinition').mockReturnValue(
      of({
        version: 2,
        configuration: {
          states: [{ ...mockInstance.currentStateConfig, actions: mockInstance.availableActions }]
        }
      } as any)
    );
    vi.spyOn(workflowService, 'startInstance').mockReturnValue(of(mockInstance));
    vi.spyOn(workflowService, 'executeAction').mockReturnValue(of(businessStep));
    vi.spyOn(partyService, 'createParty').mockReturnValue(of({ data: mockParty } as any));
    vi.spyOn(partyService, 'getPartyDetail').mockReturnValue(of({ data: mockParty } as any));
    vi.spyOn(partyService, 'updateParty').mockReturnValue(of({ data: mockParty } as any));
    vi.spyOn(workflowService, 'getInstance').mockReturnValue(of(mockInstance));
    vi.spyOn(workflowService, 'saveDraft').mockReturnValue(of(mockInstance));
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(notificationService, 'success').mockImplementation(() => {});
    vi.spyOn(notificationService, 'info').mockImplementation(() => {});
    vi.spyOn(notificationService, 'warning').mockImplementation(() => {});
    vi.spyOn(notificationService, 'error').mockImplementation(() => {});

    fixture = TestBed.createComponent(PartyCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should show the first step without starting a workflow or creating a party', () => {
    expect(component).toBeTruthy();
    expect(workflowService.getDefinition).toHaveBeenCalledWith({ referenceId: 'WDEF-LIVE' });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Partner Legal Name');
    expect(workflowService.startInstance).not.toHaveBeenCalled();
    expect(partyService.createParty).not.toHaveBeenCalled();
    expect(component.currentInstance()).toBeNull();
  });

  it('should not create anything while required fields are empty', () => {
    component.submitFirstStep();
    expect(partyService.createParty).not.toHaveBeenCalled();
    expect(workflowService.startInstance).not.toHaveBeenCalled();
  });

  it('should create one party across all steps and start the workflow with its reference', () => {
    submitFirstStep();
    expect(partyService.createParty).toHaveBeenCalledWith(
      expect.objectContaining({ typeCode: 'ENTITY', initialRoles: ['PARTNER'], displayName: 'Acme Global Supplies' })
    );
    expect(workflowService.startInstance).toHaveBeenCalledWith(
      expect.objectContaining({ workflowCode: 'PARTNER_ONBOARDING', workflowVersion: 2, businessReferenceId: 'PTY-REAL-1' })
    );
    expect(workflowService.executeAction).toHaveBeenCalledWith(
      expect.objectContaining({ instanceReferenceId: 'WINST-TEST-001', actionCode: 'SUBMIT_BASIC' })
    );
    expect(component.currentInstance()?.currentState).toBe('BUSINESS_DETAILS');

    for (const currentState of ['BANK_DETAILS', 'COMPLIANCE_REVIEW', 'END_SUCCESS']) {
      component.onWorkflowActionCompleted({ ...businessStep, currentState });
    }
    expect(partyService.createParty).toHaveBeenCalledTimes(1);
    expect(workflowService.startInstance).toHaveBeenCalledTimes(1);
    expect(partyService.updateParty).not.toHaveBeenCalled();
  });

  it('should reuse the party and the run when a retry follows a partial failure', () => {
    vi.mocked(workflowService.startInstance).mockReturnValueOnce(throwError(() => ({ status: 503 })));
    submitFirstStep();
    expect(component.submitError()).toBeTruthy();
    vi.mocked(workflowService.executeAction).mockReturnValueOnce(throwError(() => ({ status: 503 })));
    submitFirstStep();
    submitFirstStep();

    expect(partyService.createParty).toHaveBeenCalledTimes(1);
    expect(workflowService.startInstance).toHaveBeenCalledTimes(2);
    expect(component.currentInstance()?.currentState).toBe('BUSINESS_DETAILS');
  });

  it('should render page title "Register a new partner" without debug telemetry', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Register a new partner');
    expect(el.textContent).toContain('Complete the partner information and required verification steps');
    // Verify developer debug screen artifacts are NOT present
    expect(el.textContent).not.toContain('ENGINE TELEMETRY');
    expect(el.textContent).not.toContain('Transitions Made');
  });

  it('should display the 6 dynamic human-readable onboarding steps', () => {
    expect(component.workflowSteps.length).toBe(6);
    expect(component.workflowSteps[0].label).toBe('Basic Information');
    expect(component.workflowSteps[1].label).toBe('Business Details');
    expect(component.workflowSteps[2].label).toBe('Verification');
    expect(component.workflowSteps[3].label).toBe('Banking Details');
    expect(component.workflowSteps[4].label).toBe('Compliance Review');
    expect(component.workflowSteps[5].label).toBe('Confirmation');
  });

  it('should compute live partner profile details reactively', () => {
    component.onFormDataChange({
      partnerName: 'Globex Logistics Corp',
      businessType: 'PRIVATE_LIMITED',
      country: 'SG'
    });
    fixture.detectChanges();

    expect(component.livePartnerName()).toBe('Globex Logistics Corp');
    expect(component.liveBusinessType()).toBe('Private Limited Company');
    expect(component.liveCountry()).toBe('Singapore');
  });

  it('should save draft and exit to onboarding pipeline on saveAndExit()', () => {
    submitFirstStep();
    component.saveAndExit();
    expect(workflowService.saveDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        instanceReferenceId: 'WINST-TEST-001'
      })
    );
    expect(notificationService.success).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/party/onboarding']);
  });

  it('should display completion card when workflow reaches END_SUCCESS', () => {
    submitFirstStep();
    const completedInstance: WorkflowInstanceDetail = {
      ...mockInstance,
      currentState: 'END_SUCCESS',
      statusCode: 'COMPLETED'
    };

    component.onWorkflowActionCompleted(completedInstance);
    fixture.detectChanges();

    expect(component.completedInstance()).toBeTruthy();
    expect(component.isStepCompleted('BASIC_DETAILS')).toBe(true);
    expect(component.isStepCompleted('END_SUCCESS')).toBe(true);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Partner registration complete');
  });

  it('should allow toggling to direct administrative entry mode and back', () => {
    component.activeMode.set('DIRECT');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Add a person or organization');

    component.activeMode.set('WORKFLOW');
    fixture.detectChanges();
    expect(el.textContent).toContain('Register a new partner');
  });
});
