import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi, describe, beforeEach, afterEach, it, expect } from 'vitest';
import { WorkflowDesignerComponent } from './workflow-designer.component';
import { WorkflowCanvasComponent } from './components/workflow-canvas/workflow-canvas.component';
import { WorkflowService } from '../services/workflow.service';
import { StateConfig, TransitionConfig, WorkflowConfig, WorkflowDefinitionDetail } from '../models/workflow.models';

describe('WorkflowDesignerComponent', () => {
  let component: WorkflowDesignerComponent;
  let fixture: ComponentFixture<WorkflowDesignerComponent>;
  let router: Router;
  let workflowServiceSpy: any;

  const mockDetail: WorkflowDefinitionDetail = {
    id: 1,
    referenceId: 'WF-DEF-100',
    workflowCode: 'PARTNER_ONBOARDING',
    workflowName: 'Partner Onboarding',
    version: 1,
    statusCode: 'DRAFT',
    activeCode: 'ACTIVE',
    totalStates: 12,
    totalTransitions: 15,
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-10-01T00:00:00Z',
    createdBy: 'ADMIN',
    configuration: {
      workflowCode: 'PARTNER_ONBOARDING',
      workflowName: 'Partner Onboarding',
      initialState: 'START',
      states: []
    }
  };

  beforeEach(async () => {
    workflowServiceSpy = {
      getDefinition: vi.fn().mockReturnValue(of(mockDetail)),
      createDefinition: vi.fn().mockReturnValue(of(mockDetail)),
      updateDefinition: vi.fn().mockReturnValue(of(mockDetail)),
      saveDefinition: vi.fn().mockReturnValue(of(mockDetail)),
      createVersion: vi.fn().mockReturnValue(of(mockDetail)),
      getVersions: vi.fn().mockReturnValue(of([mockDetail])),
      retireDefinition: vi.fn().mockReturnValue(of(mockDetail)),
      deleteDefinition: vi.fn().mockReturnValue(of({ ...mockDetail, statusCode: 'RETIRED', activeCode: 'INACTV' })),
      publishDefinition: vi.fn().mockReturnValue(of(mockDetail)),
      validateDefinition: vi.fn().mockReturnValue(of({ valid: true, errors: [] })),
      searchDefinitions: vi.fn().mockReturnValue(of({ content: [], totalElements: 0 }))
    };

    await TestBed.configureTestingModule({
      imports: [WorkflowDesignerComponent],
      providers: [
        { provide: WorkflowService, useValue: workflowServiceSpy },
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(WorkflowDesignerComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('1. should initialize with Starter Partner Onboarding flow (12+ states)', () => {
    const config = component.workflowConfig();
    expect(config).toBeTruthy();
    expect(config?.workflowCode).toBe('PARTNER_ONBOARDING');
    expect(config?.states.length).toBeGreaterThanOrEqual(12);
    expect(config?.initialState).toBe('START');
  });

  it('2. should render State Palette with correct state types and zero "node" text', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const palette = compiled.querySelector('app-state-palette');
    expect(palette).toBeTruthy();

    const titles = Array.from(palette!.querySelectorAll('.state-card-title')).map(el => el.textContent?.trim());
    expect(titles).toContain('Start State');
    expect(titles).toContain('User Task');
    expect(titles).toContain('System Task');
    expect(titles).toContain('Decision State');
    expect(titles).toContain('Fork State');
    expect(titles).toContain('Join State');
    expect(titles).toContain('End State');

    // Strict domain terminology: ensure no "node" word in palette DOM
    expect(palette!.textContent?.toLowerCase()).not.toContain('node');
  });

  it('3. should add a new State to canvas when selected from State Palette', () => {
    const initialCount = component.workflowConfig()?.states.length || 0;
    component.addState('INPUT');

    const updatedConfig = component.workflowConfig();
    expect(updatedConfig?.states.length).toBe(initialCount + 1);

    const newlyAdded = updatedConfig?.states[updatedConfig.states.length - 1];
    expect(newlyAdded?.stateType).toBe('INPUT');
    expect(component.selectedState()?.stateCode).toBe(newlyAdded?.stateCode);
  });

  it('4. should select a State and open State Configuration on the right', () => {
    const basicDetails = component.workflowConfig()?.states.find(s => s.stateCode === 'BASIC_DETAILS')!;
    component.selectState(basicDetails);
    fixture.detectChanges();

    expect(component.selectedState()?.stateCode).toBe('BASIC_DETAILS');
    expect(component.selectedTransition()).toBeNull();

    const compiled = fixture.nativeElement as HTMLElement;
    const configPanel = compiled.querySelector('app-state-configuration');
    expect(configPanel).toBeTruthy();
    expect(configPanel?.textContent).toContain('BASIC_DETAILS');
  });

  it('5. should configure form fields in State Configuration', () => {
    const basicDetails = component.workflowConfig()?.states.find(s => s.stateCode === 'BASIC_DETAILS')!;
    component.selectState(basicDetails);
    fixture.detectChanges();

    const initialFieldsCount = basicDetails.fields?.length || 0;
    const configComp = fixture.debugElement.nativeElement.querySelector('app-state-configuration');
    expect(configComp).toBeTruthy();

    if (!basicDetails.fields) basicDetails.fields = [];
    basicDetails.fields.push({
      fieldCode: 'taxNumber',
      fieldName: 'Tax Number',
      fieldType: 'TEXT',
      required: true
    });
    component.onWorkflowModified();

    expect(basicDetails.fields.length).toBe(initialFieldsCount + 1);
    expect(component.canUndo()).toBe(true);
  });

  it('6. should configure transition and open Transition Configuration when edge is clicked', () => {
    const t = component.workflowConfig()?.states[0].transitions?.[0]!;
    expect(t).toBeTruthy();

    component.selectTransition(t);
    fixture.detectChanges();

    expect(component.selectedTransition()?.transitionCode).toBe(t.transitionCode);
    expect(component.selectedState()).toBeNull();

    const compiled = fixture.nativeElement as HTMLElement;
    const transPanel = compiled.querySelector('app-transition-configuration');
    expect(transPanel).toBeTruthy();
    expect(transPanel?.textContent).toContain(t.fromState);
    expect(transPanel?.textContent).toContain(t.toState);
  });

  it('7. should dynamically recalculate connected transition edges when a State is moved', () => {
    const canvasComp = fixture.debugElement.query(By.directive(WorkflowCanvasComponent))?.componentInstance;
    expect(canvasComp).toBeTruthy();

    const basicDetails = component.workflowConfig()?.states.find(s => s.stateCode === 'BASIC_DETAILS')!;
    const initialTransitions = canvasComp.canvasTransitions();
    const connBefore = initialTransitions.find((c: any) => c.transition.fromState === 'BASIC_DETAILS');
    expect(connBefore).toBeTruthy();
    const initialMidX = connBefore.midX;

    // Simulate moving BASIC_DETAILS card
    basicDetails.layout = { x: 500, y: 300 };
    canvasComp.layoutRevision.update((r: number) => r + 1);

    const updatedTransitions = canvasComp.canvasTransitions();
    const connAfter = updatedTransitions.find((c: any) => c.transition.fromState === 'BASIC_DETAILS');
    expect(connAfter).toBeTruthy();
    expect(connAfter.midX).not.toBe(initialMidX);
  });

  it('8. should recalculate Decision State branches (Yes and No) when Decision State moves', () => {
    const canvasComp = fixture.debugElement.query(By.directive(WorkflowCanvasComponent))?.componentInstance;
    const decisionState = component.workflowConfig()?.states.find(s => s.stateCode === 'KYC_REQUIRED')!;
    expect(decisionState).toBeTruthy();

    const transitionsBefore = canvasComp.canvasTransitions();
    const yesConnBefore = transitionsBefore.find((c: any) => c.transition.fromState === 'KYC_REQUIRED' && c.label === 'Yes');
    expect(yesConnBefore).toBeTruthy();

    // Move decision state
    decisionState.layout = { x: 900, y: 450 };
    canvasComp.layoutRevision.update((r: number) => r + 1);

    const transitionsAfter = canvasComp.canvasTransitions();
    const yesConnAfter = transitionsAfter.find((c: any) => c.transition.fromState === 'KYC_REQUIRED' && c.label === 'Yes');
    expect(yesConnAfter).toBeTruthy();
    expect(yesConnAfter.midX).not.toBe(yesConnBefore.midX);
  });

  it('9. should support Undo and Redo operations', () => {
    const initialStatesCount = component.workflowConfig()?.states.length || 0;
    expect(component.canUndo()).toBe(false);

    component.addState('FORK');
    expect(component.workflowConfig()?.states.length).toBe(initialStatesCount + 1);
    expect(component.canUndo()).toBe(true);

    component.undo();
    expect(component.workflowConfig()?.states.length).toBe(initialStatesCount);
    expect(component.canRedo()).toBe(true);

    component.redo();
    expect(component.workflowConfig()?.states.length).toBe(initialStatesCount + 1);
  });

  it('10. should zoom in, zoom out, reset zoom, and fit to screen', () => {
    expect(component.canvasZoom()).toBe(1);

    component.zoomIn();
    expect(component.canvasZoom()).toBe(1.1);

    component.zoomOut();
    expect(component.canvasZoom()).toBe(1);

    component.zoomIn();
    component.zoomIn();
    expect(component.canvasZoom()).toBe(1.2);

    component.resetZoom();
    expect(component.canvasZoom()).toBe(1);

    component.fitToScreen();
    expect(component.canvasZoom()).toBe(0.9);
  });

  it('11. should toggle grid display', () => {
    expect(component.showGrid()).toBe(true);
    component.toggleGrid();
    expect(component.showGrid()).toBe(false);
    component.toggleGrid();
    expect(component.showGrid()).toBe(true);
  });

  it('12. should open and close JSON View modal', () => {
    expect(component.showJsonModal()).toBe(false);

    component.showJsonModal.set(true);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const jsonModal = compiled.querySelector('app-workflow-json-modal');
    expect(jsonModal).toBeTruthy();
    expect(jsonModal?.textContent).toContain('PARTNER_ONBOARDING');

    component.showJsonModal.set(false);
    fixture.detectChanges();
    expect(compiled.querySelector('app-workflow-json-modal')).toBeNull();
  });

  it('13. should open and close Schema View modal', () => {
    expect(component.showSchemaModal()).toBe(false);

    component.showSchemaModal.set(true);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const schemaModal = compiled.querySelector('app-workflow-schema-modal');
    expect(schemaModal).toBeTruthy();
    expect(schemaModal?.textContent).toContain('Workflow Logical Schema');

    component.showSchemaModal.set(false);
    fixture.detectChanges();
    expect(compiled.querySelector('app-workflow-schema-modal')).toBeNull();
  });

  it('14. should toggle Full Screen mode and display temporary drawer on state selection', () => {
    expect(component.isFullscreen()).toBe(false);

    component.toggleFullScreen();
    fixture.detectChanges();

    expect(component.isFullscreen()).toBe(true);
    const compiled = fixture.nativeElement as HTMLElement;

    // In Full Screen: State Palette is retained on left, top header is replaced by compact fs bar
    expect(compiled.querySelector('app-state-palette')).toBeTruthy();
    expect(compiled.querySelector('.designer-header')).toBeNull();
    expect(compiled.querySelector('.fullscreen-top-bar')).toBeTruthy();

    // Selecting a state in Full Screen opens the floating drawer
    const panState = component.workflowConfig()?.states.find(s => s.stateCode === 'VERIFY_PAN')!;
    component.selectState(panState);
    fixture.detectChanges();

    const drawer = compiled.querySelector('.fullscreen-floating-drawer');
    expect(drawer).toBeTruthy();
    expect(drawer?.textContent).toContain('VERIFY_PAN');

    // Exit Full Screen restores normal mode
    component.toggleFullScreen();
    fixture.detectChanges();
    expect(component.isFullscreen()).toBe(false);
    expect(compiled.querySelector('app-state-palette')).toBeTruthy();
  });

  it('15. should call WorkflowService to save draft', () => {
    component.saveDraft();
    expect(workflowServiceSpy.saveDefinition).toHaveBeenCalled();
  });

  it('16. should navigate to simulator with workflowCode on Simulate', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    component.testInSimulator();
    expect(navigateSpy).toHaveBeenCalledWith(['/workflows/simulator'], {
      queryParams: { workflowCode: 'PARTNER_ONBOARDING' }
    });
  });

  it('17. should duplicate a state with clean name and copy suffix', () => {
    const initialCount = component.workflowConfig()?.states.length || 0;
    const panState = component.workflowConfig()?.states.find(s => s.stateCode === 'VERIFY_PAN')!;
    component.duplicateState(panState);

    const states = component.workflowConfig()?.states || [];
    expect(states.length).toBe(initialCount + 1);
    const copyState = states.find(s => s.stateCode === 'VERIFY_PAN_COPY');
    expect(copyState).toBeTruthy();
    expect(copyState?.stateName).toContain('Copy');
  });

  it('18. should strictly avoid the word "node" in user-facing UI labels and DOM classes', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const innerHtmlLower = compiled.innerHTML.toLowerCase();

    // Confirm no occurrences of circle-node, left-node, node-type, node-card
    expect(innerHtmlLower).not.toContain('circle-node');
    expect(innerHtmlLower).not.toContain('node-card');
    expect(innerHtmlLower).not.toContain('node-type');
    expect(innerHtmlLower).not.toContain('left-node');
    expect(innerHtmlLower).not.toContain('node configuration');
    expect(innerHtmlLower).not.toContain('node palette');
  });

  it('19. should allow collapsing and expanding the State Palette sidebar', () => {
    expect(component.isPaletteCollapsed()).toBe(false);
    const compiled = fixture.nativeElement as HTMLElement;
    const paletteEl = compiled.querySelector('app-state-palette');
    expect(paletteEl?.classList.contains('collapsed')).toBe(false);
    expect(compiled.querySelector('.btn-expand-palette-dock')).toBeNull();

    // Collapse via toggle
    component.togglePaletteCollapse();
    fixture.detectChanges();

    expect(component.isPaletteCollapsed()).toBe(true);
    expect(paletteEl?.classList.contains('collapsed')).toBe(true);
    expect(compiled.querySelector('.btn-expand-palette-dock')).toBeTruthy();

    // Expand via toggle
    component.togglePaletteCollapse();
    fixture.detectChanges();

    expect(component.isPaletteCollapsed()).toBe(false);
    expect(paletteEl?.classList.contains('collapsed')).toBe(false);
    expect(compiled.querySelector('.btn-expand-palette-dock')).toBeNull();
  });

  it('20. should prevent saving draft when workflow definition is published', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    workflowServiceSpy.saveDefinition.mockClear();
    component.definition.set({
      ...mockDetail,
      statusCode: 'PUBLISHED'
    });

    component.saveDraft();
    expect(workflowServiceSpy.saveDefinition).not.toHaveBeenCalled();
  });

  it('21. should call createVersion when createNewVersion is triggered', () => {
    component.definition.set({
      ...mockDetail,
      statusCode: 'PUBLISHED'
    });

    component.createNewVersion();
    expect(workflowServiceSpy.createVersion).toHaveBeenCalledWith(expect.objectContaining({
      workflowCode: 'PARTNER_ONBOARDING'
    }));
  });

  it('22. should delete a state and clean up linked transitions with fresh signal reference', () => {
    const config = component.workflowConfig();
    expect(config).toBeTruthy();
    const initialCount = config!.states.length;
    const target = config!.states.find(s => s.stateCode === 'BASIC_DETAILS')!;

    component.deleteState(target);

    const updatedConfig = component.workflowConfig();
    expect(updatedConfig?.states.length).toBe(initialCount - 1);
    expect(updatedConfig?.states.some(s => s.stateCode === 'BASIC_DETAILS')).toBe(false);
    // Ensure transitions pointing to BASIC_DETAILS are cleaned up
    for (const s of updatedConfig?.states || []) {
      for (const t of s.transitions || []) {
        expect(t.toState).not.toBe('BASIC_DETAILS');
      }
    }
  });

  it('23. should open inactivate modal and call deleteDefinition on confirm without data loss', () => {
    component.definition.set({
      ...mockDetail,
      statusCode: 'ACTIVE',
      activeCode: 'ACTV'
    });

    component.openInactivateModal();
    expect(component.showInactivateModal()).toBe(true);

    component.confirmInactivate();

    expect(workflowServiceSpy.deleteDefinition).toHaveBeenCalledWith(expect.objectContaining({
      referenceId: mockDetail.referenceId,
      workflowCode: 'PARTNER_ONBOARDING',
      version: 1
    }));
    expect(component.showInactivateModal()).toBe(false);
  });
});
