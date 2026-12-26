import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WorkflowRuntimeFormComponent } from './workflow-runtime-form.component';

describe('WorkflowRuntimeFormComponent', () => {
  let fixture: ComponentFixture<WorkflowRuntimeFormComponent>;
  let http: HttpTestingController;
  let el: HTMLElement;

  const run = {
    referenceId: 'WINST1',
    currentState: 'DETAILS',
    statusCode: 'IN_PROGRESS',
    currentStateData: { name: 'Acme' },
    availableActions: [{ actionCode: 'NEXT', actionName: 'Continue', actionType: 'PRIMARY' }],
    currentStateConfig: {
      stateCode: 'DETAILS',
      stateName: 'Details',
      stateType: 'INPUT',
      fields: [
        { fieldCode: 'name', fieldName: 'Name', fieldType: 'TEXT', required: true },
        { fieldCode: 'country', fieldName: 'Country', fieldType: 'TEXT', required: false },
      ],
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [WorkflowRuntimeFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(WorkflowRuntimeFormComponent);
    fixture.componentInstance.instanceReferenceId = 'WINST1';
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function load(detail: object = run): void {
    http.expectOne('/api/v1/workflow/instances/get').flush({ success: true, data: detail });
    fixture.detectChanges();
  }

  function clickAction(): void {
    const button = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Continue'));
    button!.click();
    fixture.detectChanges();
  }

  it('shows a required error and sends nothing when a required field is empty', () => {
    load({ ...run, currentStateData: {} });
    clickAction();
    expect(el.querySelector('#wf-name-help')?.textContent).toContain('Enter a value for Name.');
    http.expectNone('/api/v1/workflow/instances/execute-action');
  });

  it('puts server messages under the field they name and the rest above the form', () => {
    load();
    clickAction();
    http.expectOne('/api/v1/workflow/instances/execute-action').flush(
      {
        message:
          "Form validation failed for state: Field 'Country' (country) is required; Partner is on hold",
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    expect(el.querySelector('#wf-country-help')?.textContent).toContain('Country is required.');
    expect(el.querySelector('[role=alert]')?.textContent).toBe('Partner is on hold');
  });

  it('sends the form data and moves on to the data of the next step', () => {
    load();
    clickAction();
    const request = http.expectOne('/api/v1/workflow/instances/execute-action');
    expect(request.request.body).toEqual({
      instanceReferenceId: 'WINST1',
      actionCode: 'NEXT',
      data: { name: 'Acme' },
      actor: 'USER',
    });
    request.flush({ data: { ...run, currentState: 'REVIEW', currentStateData: {} } });
    expect(fixture.componentInstance.formData()).toEqual({});
  });
});
