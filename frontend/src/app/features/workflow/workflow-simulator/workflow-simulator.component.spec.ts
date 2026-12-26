import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { WorkflowSimulatorComponent } from './workflow-simulator.component';

describe('WorkflowSimulatorComponent', () => {
  const run = '/api/v1/workflow/simulator/run';
  const configuration = {
    workflowCode: 'W',
    workflowName: 'W',
    initialState: 'START',
    states: [
      { stateCode: 'START', stateName: 'Start', stateType: 'INITIAL' },
      { stateCode: 'A', stateName: 'First', stateType: 'INPUT' },
      { stateCode: 'B', stateName: 'Second', stateType: 'INPUT' },
    ],
  };

  const settle = () => new Promise((resolve) => setTimeout(resolve));

  it('replays every earlier action, because the service always starts at the first state', async () => {
    TestBed.configureTestingModule({
      imports: [WorkflowSimulatorComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(WorkflowSimulatorComponent);
    fixture.componentRef.setInput('definition', 'WDEF1');
    fixture.detectChanges();
    const component = fixture.componentInstance;

    http.expectOne('/api/v1/workflow/definitions/search').flush({ data: { items: [] } });
    http.expectOne('/api/v1/workflow/definitions/get').flush({ data: { referenceId: 'WDEF1', configuration } });

    const first = http.expectOne(run);
    expect(first.request.body.actionSequence).toEqual([{ actionCode: '*', stepData: {} }]);
    first.flush({ data: { completed: false, finalState: 'A', path: ['START', 'A'], steps: [], errors: [], accumulatedData: {} } });
    await settle();
    expect(component.state()?.stateName).toBe('First');

    component.stepData.set({ name: 'Acme' });
    component.take('NEXT');
    const second = http.expectOne(run);
    expect(second.request.body.actionSequence).toEqual([
      { actionCode: '*', stepData: {} },
      { actionCode: 'NEXT', stepData: { name: 'Acme' } },
    ]);

    // A step that cannot be taken leaves the run where it was.
    second.flush({ data: { completed: false, finalState: 'A', path: ['START', 'A'], steps: [], errors: ['No valid transition'], accumulatedData: {} } });
    await settle();
    expect(component.error()).toBe('No valid transition');
    expect(component.taken().length).toBe(1);
    expect(component.stepData()).toEqual({ name: 'Acme' });
  });
});
