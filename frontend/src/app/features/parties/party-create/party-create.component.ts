import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { catchError, map, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { CreatePartyRequest, Party } from '../../../core/models/party.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PartyService } from '../../../core/services/party.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { StateConfig, WorkflowInstanceDetail } from '../../workflow/models/workflow.models';
import { WorkflowService } from '../../workflow/services/workflow.service';
import { WorkflowFieldsComponent } from '../../workflow/workflow-runtime-form/workflow-fields.component';
import { WorkflowRuntimeFormComponent } from '../../workflow/workflow-runtime-form/workflow-runtime-form.component';
import { PARTY_ROLES, statusLabel } from '../party-list/party-labels';

export interface WorkflowStepItem {
  code: string;
  label: string;
  number: number;
}

const WORKFLOW_CODE = 'PARTNER_ONBOARDING';

/** States the engine can sit in that belong to one of the visible steps. */
const STATE_TO_STEP: Record<string, string> = {
  START: 'BASIC_DETAILS',
  CORRECTION_REQUIRED: 'VALIDATE_PARTNER',
  REFRESH_PARTY: 'COMPLIANCE_REVIEW',
  ACTIVATE_PARTY: 'COMPLIANCE_REVIEW',
};

@Component({
  selector: 'app-party-create',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterModule,
    PageHeaderComponent,
    IconComponent,
    SkeletonComponent,
    LabelPipe,
    StatusBadgeComponent,
    WorkflowFieldsComponent,
    WorkflowRuntimeFormComponent,
  ],
  template: `
    <div class="page">
      <app-page-header
        [title]="activeMode() === 'WORKFLOW' ? 'Register a new partner' : 'Add a person or organization'"
        [subtitle]="
          activeMode() === 'WORKFLOW'
            ? 'Complete the partner information and required verification steps'
            : 'Creates the record straight away as a draft, without the verification steps.'
        "
        [breadcrumbs]="[
          { label: 'People and organizations', url: '/party/people' },
          { label: activeMode() === 'WORKFLOW' ? 'Register partner' : 'Add party' },
        ]"
      >
        @if (activeMode() === 'WORKFLOW' && currentInstance() && !completedInstance()) {
          <button type="button" class="btn btn-secondary" [disabled]="savingDraft()" (click)="saveAndExit()">
            @if (savingDraft()) {
              <span class="spinner"></span>
            }
            Save and exit
          </button>
        }
        <a routerLink="/party/people" class="btn btn-secondary">Cancel</a>
      </app-page-header>

      <div class="segmented" role="group" aria-label="How to add the party">
        <button
          type="button"
          [attr.aria-pressed]="activeMode() === 'WORKFLOW'"
          (click)="activeMode.set('WORKFLOW')"
        >
          Partner registration
        </button>
        <button type="button" [attr.aria-pressed]="activeMode() === 'DIRECT'" (click)="activeMode.set('DIRECT')">
          Direct entry
        </button>
      </div>

      @if (activeMode() === 'WORKFLOW') {
        <ol class="steps panel" aria-label="Registration progress">
          @for (step of workflowSteps; track step.code) {
            <li
              [class.current]="isCurrentStep(step.code)"
              [class.done]="isStepCompleted(step.code)"
              [attr.aria-current]="isCurrentStep(step.code) ? 'step' : null"
            >
              <span class="mark">
                @if (isStepCompleted(step.code)) {
                  <app-icon name="check" />
                  <span class="sr-only">Done:</span>
                } @else {
                  {{ step.number }}
                }
              </span>
              <span class="step-name">{{ step.label | label }}</span>
            </li>
          }
        </ol>

        @if (loadingRegistration()) {
          <div class="panel panel-body" aria-busy="true"><app-skeleton [lines]="6" height="32px" gap="16px" /></div>
        } @else if (completedInstance()) {
          <section class="panel">
            <div class="panel-head"><h2>Partner registration complete</h2></div>
            <div class="panel-body flex flex-col gap-5">
              <p>{{ partnerDisplayName() }} has been through every registration step.</p>
              <dl class="facts">
                <div>
                  <dt>Legal name</dt>
                  <dd>{{ partnerDisplayName() }}</dd>
                </div>
                @if (party(); as p) {
                  <div>
                    <dt>Status</dt>
                    <dd><app-status-badge [status]="p.statusCode" [customLabel]="statusLabel(p.statusCode)" /></dd>
                  </div>
                }
                @if (liveBusinessType()) {
                  <div>
                    <dt>Business type</dt>
                    <dd>{{ liveBusinessType() }}</dd>
                  </div>
                }
                <div>
                  <dt>Party reference</dt>
                  <dd class="font-mono">{{ businessRefId() || 'Given after this step' }}</dd>
                </div>
              </dl>
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-secondary" (click)="restartSession()">Register another partner</button>
              @if (party(); as p) {
                <a [routerLink]="['/party/people', p.referenceId]" class="btn btn-primary">View partner</a>
              } @else {
                <a routerLink="/party/people" class="btn btn-primary">View all parties</a>
              }
            </div>
          </section>
        } @else if (currentInstance() || firstStep()) {
          @if (currentInstance() && partyMissing()) {
            <div class="notice notice-warning flex-wrap items-center justify-between" role="alert">
              <span>This registration has no party record, so it cannot be approved. Start a new one instead.</span>
              <button type="button" class="btn btn-secondary btn-sm" (click)="restartSession()">
                Start a new registration
              </button>
            </div>
          }
          <div class="split">
            @if (currentInstance(); as instance) {
              <app-workflow-runtime-form
                [instanceReferenceId]="instance.referenceId"
                [hideTechnicalBadges]="true"
                [stepPrefix]="currentStepPrefix()"
                (actionCompleted)="onWorkflowActionCompleted($event)"
                (formDataChange)="onFormDataChange($event)"
                (draftSaved)="onDraftSaved($event)"
              />
            } @else if (firstStep(); as step) {
              <form class="panel first-step" (submit)="$event.preventDefault(); submitFirstStep()" novalidate>
                <div class="panel-head">
                  <div>
                    <h2 class="h3">{{ step.stateName }}</h2>
                    <span class="cell-sub">{{ currentStepPrefix() }}</span>
                  </div>
                </div>
                <div class="panel-body flex flex-col gap-5">
                  @if (submitError()) {
                    <div class="notice notice-danger" role="alert">{{ submitError() }}</div>
                  }
                  <app-workflow-fields
                    [fields]="step.fields ?? []"
                    [data]="liveFormData()"
                    (dataChange)="onFormDataChange($event)"
                  />
                </div>
                <div class="form-actions">
                  <button type="submit" class="btn btn-primary" [disabled]="submittingFirstStep()">
                    @if (submittingFirstStep()) {
                      <span class="spinner"></span>
                    }
                    {{ step.actions?.[0]?.actionName || 'Continue' }}
                  </button>
                </div>
              </form>
            }
            <aside class="panel">
              <div class="panel-head"><h2>This registration</h2></div>
              <dl class="facts panel-body">
                <div>
                  <dt>Legal name</dt>
                  <dd>{{ livePartnerName() || party()?.displayName || 'Not entered yet' }}</dd>
                </div>
                <div>
                  <dt>Business type</dt>
                  <dd>{{ liveBusinessType() || 'Not entered yet' }}</dd>
                </div>
                @if (liveCountry() || !currentInstance()) {
                  <div>
                    <dt>Country</dt>
                    <dd>{{ liveCountry() || 'Not entered yet' }}</dd>
                  </div>
                }
                <div>
                  <dt>Party reference</dt>
                  <dd class="font-mono">{{ businessRefId() || 'Given after this step' }}</dd>
                </div>
              </dl>
            </aside>
          </div>
        } @else {
          <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
            <span>{{ workflowError() || 'The registration form could not be loaded.' }}</span>
            <span class="flex flex-wrap gap-2">
              <button type="button" class="btn btn-secondary btn-sm" (click)="beginSession()">Try again</button>
              @if (route.snapshot.queryParams['instanceRef']) {
                <button type="button" class="btn btn-secondary btn-sm" (click)="restartSession()">
                  Start a new registration
                </button>
              }
            </span>
          </div>
        }
      } @else {
        <form class="panel" [formGroup]="directForm" (ngSubmit)="onDirectSubmit()" novalidate>
          <section class="form-section">
            <div class="form-section-intro">
              <h2>Type</h2>
              <p>This cannot be changed later.</p>
            </div>
            <div class="form-fields" role="radiogroup" aria-label="Type">
              <label class="choice">
                <input type="radio" formControlName="typeCode" value="ENTITY" />
                <span>
                  <span class="cell-main">Organization</span>
                  <span class="cell-sub">A company, agency or other legal entity</span>
                </span>
              </label>
              <label class="choice">
                <input type="radio" formControlName="typeCode" value="PERSON" />
                <span>
                  <span class="cell-main">Person</span>
                  <span class="cell-sub">An individual, such as a customer or creator</span>
                </span>
              </label>
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-intro">
              <h2>Name</h2>
              <p>The first is shown across the app. The legal name is for contracts and checks.</p>
            </div>
            <div class="form-fields">
              <div class="form-group">
                <label for="directDisplayName" class="form-label"
                  >{{ isPerson ? 'Full name' : 'Organization name' }}<span class="required">*</span></label
                >
                <input
                  id="directDisplayName"
                  type="text"
                  class="form-control"
                  formControlName="displayName"
                  maxlength="255"
                  [class.is-invalid]="showError('displayName')"
                  [attr.aria-describedby]="showError('displayName') ? 'directDisplayNameError' : null"
                />
                @if (showError('displayName')) {
                  <span class="form-error" id="directDisplayNameError">Enter a name of at least 2 characters.</span>
                }
              </div>
              <div class="form-group">
                <label for="directLegalName" class="form-label">Legal name</label>
                <input id="directLegalName" type="text" class="form-control" formControlName="legalName" maxlength="255" />
                <span class="form-hint">
                  Leave empty if it is the same as the {{ isPerson ? 'full name' : 'organization name' }}.
                </span>
              </div>
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-intro">
              <h2>Contact</h2>
              <p>Saved as the main email and phone. You can add more later.</p>
            </div>
            <div class="form-fields">
              <div class="form-group">
                <label for="directEmail" class="form-label">Email</label>
                <input
                  id="directEmail"
                  type="email"
                  class="form-control"
                  formControlName="primaryEmail"
                  [class.is-invalid]="showError('primaryEmail')"
                  [attr.aria-describedby]="showError('primaryEmail') ? 'directEmailError' : null"
                />
                @if (showError('primaryEmail')) {
                  <span class="form-error" id="directEmailError">Enter an email like name&#64;example.com.</span>
                }
              </div>
              <div class="form-group">
                <label for="directPhone" class="form-label">Phone</label>
                <input id="directPhone" type="tel" class="form-control" formControlName="primaryPhone" />
              </div>
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-intro">
              <h2>Role</h2>
              <p>What they do on the platform. You can assign more roles later.</p>
            </div>
            <div class="form-fields">
              <div class="form-group">
                <label for="directRole" class="form-label">First role<span class="required">*</span></label>
                <select id="directRole" class="form-control form-select" formControlName="initialRole">
                  @for (role of roles; track role.value) {
                    <option [value]="role.value">{{ role.label }}</option>
                  }
                </select>
              </div>
            </div>
          </section>

          <div class="form-actions">
            <a routerLink="/party/people" class="btn btn-secondary">Cancel</a>
            <button type="submit" class="btn btn-primary" [disabled]="directSubmitting()">
              @if (directSubmitting()) {
                <span class="spinner"></span>
              }
              Add {{ isPerson ? 'person' : 'organization' }}
            </button>
          </div>
        </form>
      }
    </div>
  `,
  styles: [
    `
      .first-step {
        container-type: inline-size;
      }
      .segmented {
        align-self: flex-start;
      }
      .steps {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: var(--space-3);
        margin: 0;
        padding: var(--space-4) var(--space-5);
        list-style: none;
      }
      .steps li {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        color: var(--text-muted);
        font-size: var(--font-size-sm);
      }
      .steps .current {
        color: var(--text-primary);
        font-weight: 600;
      }
      .steps .done {
        color: var(--text-primary);
      }
      .mark {
        flex: none;
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
        border: 1px solid var(--border-strong);
        border-radius: 50%;
        font-size: var(--font-size-xs);
        font-variant-numeric: tabular-nums;
      }
      .current .mark {
        border-color: var(--color-primary);
        background: var(--color-primary);
        color: var(--on-primary);
      }
      .done .mark {
        border-color: var(--color-primary);
        color: var(--color-primary);
      }
      @media (max-width: 1100px) {
        .steps {
          display: flex;
        }
        .steps li:not(.current) .step-name {
          display: none;
        }
      }
    `,
  ],
})
export class PartyCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  protected readonly route = inject(ActivatedRoute);
  private readonly partyService = inject(PartyService);
  private readonly workflowService = inject(WorkflowService);
  private readonly notification = inject(NotificationService);

  readonly activeMode = signal<'WORKFLOW' | 'DIRECT'>('WORKFLOW');
  readonly businessRefId = signal<string>('');
  readonly loadingRegistration = signal<boolean>(false);
  readonly savingDraft = signal<boolean>(false);
  readonly currentInstance = signal<WorkflowInstanceDetail | null>(null);
  readonly completedInstance = signal<WorkflowInstanceDetail | null>(null);
  readonly directSubmitting = signal<boolean>(false);
  readonly workflowError = signal<string>('');
  /** The party being registered. Created once, by the first step. */
  readonly party = signal<Party | null>(null);
  /** True for old registrations whose reference never belonged to a party. */
  readonly partyMissing = signal<boolean>(false);
  /** First input step of the published workflow, shown before any run exists. */
  readonly firstStep = signal<StateConfig | null>(null);
  readonly submittingFirstStep = signal<boolean>(false);
  readonly submitError = signal<string>('');
  /** A run that started but has not accepted the first step yet; a retry reuses it. */
  private workflowVersion?: number;
  private startedInstance: WorkflowInstanceDetail | null = null;
  private readonly firstStepFields = viewChild(WorkflowFieldsComponent);
  readonly statusLabel = statusLabel;
  readonly roles = PARTY_ROLES;

  // Live form state accumulated from runtime form
  readonly liveFormData = signal<Record<string, any>>({});

  directForm!: FormGroup;

  readonly workflowSteps: WorkflowStepItem[] = [
    { code: 'BASIC_DETAILS', label: 'Basic Information', number: 1 },
    { code: 'BUSINESS_DETAILS', label: 'Business Details', number: 2 },
    { code: 'VALIDATE_PARTNER', label: 'Verification', number: 3 },
    { code: 'BANK_DETAILS', label: 'Banking Details', number: 4 },
    { code: 'COMPLIANCE_REVIEW', label: 'Compliance Review', number: 5 },
    { code: 'END_SUCCESS', label: 'Confirmation', number: 6 }
  ];

  readonly livePartnerName = computed(() => {
    const data = this.liveFormData();
    return data['partnerName'] || data['displayName'] || '';
  });

  readonly liveBusinessType = computed(() => {
    const data = this.liveFormData();
    const type = data['businessType'];
    if (!type) return '';
    switch (type) {
      case 'PRIVATE_LIMITED': return 'Private Limited Company';
      case 'PUBLIC_LIMITED': return 'Public Limited Company';
      case 'PARTNERSHIP': return 'Partnership';
      case 'LLP': return 'Limited Liability Partnership';
      case 'PROPRIETORSHIP': return 'Sole Proprietorship';
      default: return String(type);
    }
  });

  readonly liveCountry = computed(() => {
    const data = this.liveFormData();
    const c = data['country'];
    if (!c) return '';
    switch (c) {
      case 'IN': return 'India';
      case 'US': return 'United States';
      case 'GB': return 'United Kingdom';
      case 'SG': return 'Singapore';
      case 'AE': return 'United Arab Emirates';
      default: return String(c);
    }
  });

  /** The visible step the instance is in; null before it has started. */
  private readonly currentStepCode = computed(() => {
    const cur = this.currentInstance()?.currentState?.toUpperCase();
    return cur ? (STATE_TO_STEP[cur] ?? cur) : null;
  });

  readonly currentStepPrefix = computed(() => {
    const cur = this.currentStepCode() ?? 'BASIC_DETAILS';
    const step = this.workflowSteps.find((s) => s.code === cur);
    return step && step.number <= 5 ? `Step ${step.number} of 5` : '';
  });

  readonly partnerDisplayName = computed(() => {
    return this.livePartnerName() || this.party()?.displayName || this.businessRefId();
  });

  ngOnInit(): void {
    this.initDirectForm();
    this.beginSession();
  }

  /** Opens an unfinished registration, or shows an empty first step. Never starts a run. */
  beginSession(): void {
    const { instanceRef, sessionRef } = this.route.snapshot.queryParams;
    if (instanceRef) {
      this.openRegistration(this.workflowService.getInstance({ referenceId: instanceRef }));
    } else if (sessionRef) {
      this.businessRefId.set(sessionRef);
      this.openRegistration(
        this.workflowService
          .findActiveInstance({ workflowCode: WORKFLOW_CODE, businessReferenceId: sessionRef })
          .pipe(catchError((err) => (err.status === 404 ? of(null) : throwError(() => err)))),
      );
    } else {
      this.loadFirstStep();
    }
  }

  initDirectForm(): void {
    this.directForm = this.fb.group({
      typeCode: ['ENTITY', [Validators.required]],
      displayName: ['', [Validators.required, Validators.minLength(2)]],
      legalName: [''],
      primaryEmail: ['', [Validators.email]],
      primaryPhone: [''],
      initialRole: ['PARTNER']
    });
  }

  private openRegistration(request: Observable<WorkflowInstanceDetail | null>): void {
    this.loadingRegistration.set(true);
    this.workflowError.set('');
    request.subscribe({
      next: (instance) => {
        if (!instance) {
          // The party was created but its run never started.
          this.loadParty(() => this.loadFirstStep());
          return;
        }
        this.loadingRegistration.set(false);
        this.currentInstance.set(instance);
        this.businessRefId.set(instance.businessReferenceId);
        this.liveFormData.set({ ...instance.currentStateData });
        if (instance.statusCode === 'COMPLETED' || instance.currentState === 'END_SUCCESS') {
          this.completedInstance.set(instance);
        }
        this.loadParty();
      },
      error: (err) => {
        this.loadingRegistration.set(false);
        this.workflowError.set(err.error?.message || 'The registration could not be opened.');
      },
    });
  }

  private loadFirstStep(): void {
    this.loadingRegistration.set(true);
    this.workflowError.set('');
    // Asking by code alone can return an unpublished draft, so the published version is pinned, here and when the run starts.
    this.workflowService
      .getVersions({ workflowCode: WORKFLOW_CODE })
      .pipe(
        map((versions) => versions.find((v) => v.statusCode === 'PUBLISHED')),
        switchMap((published) =>
          published
            ? this.workflowService.getDefinition({ referenceId: published.referenceId })
            : throwError(() => ({ error: { message: 'Partner registration has no published workflow.' } })),
        ),
      )
      .subscribe({
      next: ({ configuration, version }) => {
        this.workflowVersion = version;
        this.loadingRegistration.set(false);
        const step = configuration.states.find((s) => s.stateCode === 'BASIC_DETAILS');
        if (step) this.firstStep.set(step);
        else this.workflowError.set('The registration form is not set up.');
      },
      error: (err) => {
        this.loadingRegistration.set(false);
        this.workflowError.set(err.error?.message || 'The registration form could not be loaded.');
      },
    });
  }

  private loadParty(then?: () => void): void {
    this.partyService.getPartyDetail(this.businessRefId()).subscribe({
      next: (res) => {
        this.party.set(res.data);
        if (then) {
          this.liveFormData.set({
            partnerName: res.data.legalName || res.data.displayName,
            contactEmail: this.mainContact(res.data, 'EMAIL')?.contactValue,
            phoneNumber: this.mainContact(res.data, 'PHONE')?.contactValue,
          });
          then();
        }
      },
      error: (err) => {
        if (err.status === 404) this.partyMissing.set(true);
        if (then) {
          this.loadingRegistration.set(false);
          this.workflowError.set(err.error?.message || 'The party could not be loaded.');
        }
      },
    });
  }

  /** Party, then run, then the step itself. A retry continues from whatever already exists. */
  submitFirstStep(): void {
    const step = this.firstStep();
    if (!step || this.submittingFirstStep() || this.firstStepFields()?.validate() === false) return;

    this.submittingFirstStep.set(true);
    this.submitError.set('');
    const data = { ...this.liveFormData() };

    this.ensureParty()
      .pipe(
        switchMap((party) => this.ensureRun(party.referenceId)),
        switchMap((run) =>
          run.currentState === step.stateCode
            ? this.workflowService.executeAction({
                instanceReferenceId: run.referenceId,
                actionCode: step.actions?.[0]?.actionCode ?? 'SUBMIT_BASIC',
                data,
                actor: 'USER',
              })
            : of(run),
        ),
      )
      .subscribe({
        next: (instance) => {
          this.submittingFirstStep.set(false);
          this.currentInstance.set(instance);
        },
        error: (err) => {
          this.submittingFirstStep.set(false);
          this.submitError.set(err.error?.message || 'This step did not go through. Try again.');
        },
      });
  }

  private ensureParty(): Observable<Party> {
    if (this.party()) return this.syncParty();
    const data = this.liveFormData();
    return this.partyService
      .createParty({
        displayName: data['partnerName'],
        legalName: data['partnerName'],
        typeCode: 'ENTITY',
        initialRoles: ['PARTNER'],
        primaryEmail: data['contactEmail'] || undefined,
        primaryPhone: data['phoneNumber'] || undefined,
      })
      .pipe(
        map((res) => res.data),
        tap((party) => {
          this.party.set(party);
          this.businessRefId.set(party.referenceId);
          // A reload finds this party again instead of creating a second one.
          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { sessionRef: party.referenceId },
            replaceUrl: true,
          });
        }),
      );
  }

  private ensureRun(partyRef: string): Observable<WorkflowInstanceDetail> {
    if (this.startedInstance) return of(this.startedInstance);
    return this.workflowService
      .startInstance({
        workflowCode: WORKFLOW_CODE,
        workflowVersion: this.workflowVersion,
        businessReferenceId: partyRef,
        businessType: 'PARTY',
        initialData: { sessionRef: partyRef, startedAt: new Date().toISOString() },
      })
      .pipe(tap((run) => (this.startedInstance = run)));
  }

  private mainContact(party: Party, type: string) {
    const all = (party.contacts ?? []).filter((c) => c.contactType === type && c.activeCode === 'ACTV');
    return all.find((c) => c.isPrimary) ?? all[0];
  }

  /** Copies a changed name, email or phone onto the party, against its current version. */
  private syncParty(): Observable<Party> {
    const { partnerName, contactEmail, phoneNumber } = this.liveFormData();
    const referenceId = this.businessRefId();
    const reload = () => this.partyService.getPartyDetail(referenceId).pipe(map((res) => res.data));

    return reload().pipe(
      switchMap((party) =>
        partnerName && partnerName !== party.legalName
          ? this.partyService
              .updateParty({ referenceId, displayName: partnerName, legalName: partnerName, version: party.version })
              .pipe(map((res) => res.data))
          : of(party),
      ),
      switchMap((party) => this.syncContact(party, 'EMAIL', contactEmail)),
      switchMap((party) => this.syncContact(party, 'PHONE', phoneNumber)),
      tap((party) => this.party.set(party)),
    );
  }

  private syncContact(party: Party, contactType: 'EMAIL' | 'PHONE', value?: string): Observable<Party> {
    const existing = this.mainContact(party, contactType);
    if (!value || value === existing?.contactValue) return of(party);
    return this.partyService
      .saveContact({
        referenceId: existing?.referenceId,
        partyReferenceId: party.referenceId,
        contactType,
        contactValue: value,
        isPrimary: true,
        isVerified: false,
      })
      .pipe(map(() => party));
  }

  onFormDataChange(data: Record<string, any>): void {
    this.liveFormData.update(existing => ({ ...existing, ...data }));
  }

  onDraftSaved(updatedInstance: WorkflowInstanceDetail): void {
    this.currentInstance.set(updatedInstance);
    this.notification.success('You can come back to this registration later.', 'Progress saved');
  }

  saveAndExit(): void {
    const inst = this.currentInstance();
    if (!inst) {
      this.router.navigate(['/party/onboarding']);
      return;
    }

    this.savingDraft.set(true);
    this.workflowService.saveDraft({
      instanceReferenceId: inst.referenceId,
      data: this.liveFormData(),
      actor: 'USER'
    }).subscribe({
      next: () => {
        this.savingDraft.set(false);
        this.notification.success(
          'You can continue this registration from the onboarding page.',
          'Progress saved'
        );
        this.router.navigate(['/party/onboarding']);
      },
      error: (err) => {
        this.savingDraft.set(false);
        this.notification.error(err.error?.message || 'Your progress could not be saved');
      }
    });
  }

  onWorkflowActionCompleted(updatedInstance: WorkflowInstanceDetail): void {
    const leftFirstStep = this.currentInstance()?.currentState === 'BASIC_DETAILS';
    this.currentInstance.set(updatedInstance);
    this.onFormDataChange(updatedInstance.currentStateData ?? {});

    if (
      updatedInstance.currentState === 'APPROVED' ||
      updatedInstance.currentState === 'END_SUCCESS' ||
      updatedInstance.statusCode === 'COMPLETED'
    ) {
      this.completedInstance.set(updatedInstance);
      this.notification.success(`${this.partnerDisplayName()} is registered`, 'Registration complete');
      this.loadParty();
    } else if (leftFirstStep && this.party()) {
      // Only a resumed first step can change what the party holds.
      this.syncParty().subscribe({
        error: (err) =>
          this.notification.error(err.error?.message || 'The new name or contact was not saved on the party'),
      });
    }
  }

  isCurrentStep(stepCode: string): boolean {
    return !this.completedInstance() && (this.currentStepCode() ?? 'BASIC_DETAILS') === stepCode;
  }

  isStepCompleted(stepCode: string): boolean {
    const cur = this.currentStepCode();
    if (!cur) return false;
    if (this.completedInstance() || cur === 'END_SUCCESS') return true;
    return (
      this.workflowSteps.findIndex((s) => s.code === stepCode) <
      this.workflowSteps.findIndex((s) => s.code === cur)
    );
  }

  restartSession(): void {
    this.currentInstance.set(null);
    this.completedInstance.set(null);
    this.liveFormData.set({});
    this.party.set(null);
    this.partyMissing.set(false);
    this.businessRefId.set('');
    this.submitError.set('');
    this.startedInstance = null;
    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    this.loadFirstStep();
  }

  get isPerson(): boolean {
    return this.directForm.value.typeCode === 'PERSON';
  }

  showError(field: string): boolean {
    const control = this.directForm.get(field);
    return !!control && control.touched && control.invalid;
  }

  onDirectSubmit(): void {
    if (this.directForm.invalid) {
      this.directForm.markAllAsTouched();
      return;
    }

    this.directSubmitting.set(true);
    const val = this.directForm.value;

    const req: CreatePartyRequest = {
      typeCode: val.typeCode,
      displayName: val.displayName,
      legalName: val.legalName || undefined,
      initialRoles: [val.initialRole || 'PARTNER'],
      primaryEmail: val.primaryEmail || undefined,
      primaryPhone: val.primaryPhone || undefined
    };

    this.partyService.createParty(req).subscribe({
      next: (res) => {
        this.directSubmitting.set(false);
        this.notification.success(`${res.data.displayName} added`, val.typeCode === 'PERSON' ? 'Person added' : 'Organization added');
        this.router.navigate(['/party/people', res.data.referenceId]);
      },
      error: (err) => {
        this.directSubmitting.set(false);
        this.notification.error(err.error?.message || 'The party could not be added');
      }
    });
  }
}
