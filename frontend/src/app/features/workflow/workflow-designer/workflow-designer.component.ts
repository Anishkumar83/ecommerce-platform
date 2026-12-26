import { DatePipe, Location } from '@angular/common';
import { afterNextRender, Component, computed, DestroyRef, inject, Injector, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import {
  StateConfig,
  StateType,
  TransitionConfig,
  WorkflowConfig,
  WorkflowDefinitionDetail,
  WorkflowDefinitionSummary,
  WorkflowValidationResult,
} from '../models/workflow.models';
import { WorkflowService } from '../services/workflow.service';
import { CanvasToolbarComponent } from './components/canvas-toolbar/canvas-toolbar.component';
import { StateConfigurationComponent } from './components/state-configuration/state-configuration.component';
import { StatePaletteComponent } from './components/state-palette/state-palette.component';
import { STATE_TYPES } from './components/state-types';
import { TransitionConfigurationComponent } from './components/transition-configuration/transition-configuration.component';
import { arrangeStates, freeSpot, needsArranging, placeAt } from './components/workflow-canvas/canvas-geometry';
import { WorkflowCanvasComponent } from './components/workflow-canvas/workflow-canvas.component';
import { WorkflowJsonModalComponent } from './components/workflow-json-modal/workflow-json-modal.component';
import { WorkflowSchemaModalComponent } from './components/workflow-schema-modal/workflow-schema-modal.component';
import { merchantVerificationTemplate, partnerOnboardingTemplate, simpleApprovalTemplate } from './workflow-templates';

const MAX_HISTORY = 30;
/** Opening a workflow never shrinks it below the size where names are readable. */
const MIN_OPENING_ZOOM = 0.7;

@Component({
  selector: 'app-workflow-designer',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    IconComponent,
    StatusBadgeComponent,
    ModalComponent,
    DrawerComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    StatePaletteComponent,
    CanvasToolbarComponent,
    WorkflowCanvasComponent,
    StateConfigurationComponent,
    TransitionConfigurationComponent,
    WorkflowJsonModalComponent,
    WorkflowSchemaModalComponent,
  ],
  host: {
    '[class.fullscreen]': 'isFullscreen()',
    '(window:keydown)': 'handleKeyboardShortcuts($event)',
    '(document:click)': 'openMenu.set(null)',
  },
  template: `
    <header [class.designer-header]="!isFullscreen()" [class.fullscreen-top-bar]="isFullscreen()">
      @if (isFullscreen()) {
        <button type="button" class="btn btn-secondary btn-sm" (click)="toggleFullScreen()"><app-icon name="x" /> Exit full screen</button>
      } @else {
        <a class="btn-icon" routerLink="/workflow/list" aria-label="Back to workflows" title="Back to workflows"><app-icon name="arrow-left" /></a>
      }
      <h1 [title]="workflowConfig()?.workflowName ?? ''">{{ workflowConfig()?.workflowName || 'Workflow' }}</h1>

      @if (definition(); as def) {
        <div class="menu-wrap">
          <button type="button" class="btn btn-ghost btn-sm" aria-haspopup="menu" [attr.aria-expanded]="openMenu() === 'version'" (click)="toggleMenu('version', $event)">
            Version {{ def.version }} <app-icon name="chevron-down" [size]="14" />
          </button>
          @if (openMenu() === 'version') {
            <div class="menu left" role="menu">
              @for (v of versions(); track v.referenceId) {
                <button type="button" role="menuitem" [class.current]="v.referenceId === def.referenceId" (click)="selectVersion(v)">
                  <span class="grow">Version {{ v.version }}<span class="cell-sub">{{ v.updatedAt | date: 'd MMM y' }}</span></span>
                  <app-status-badge [status]="v.statusCode" />
                </button>
              } @empty {
                <p>The version list could not be loaded.</p>
              }
            </div>
          }
        </div>
        <app-status-badge [status]="def.statusCode" />
      }

      @if (workflowConfig()) {
        <button type="button" class="btn btn-ghost btn-sm check" [class.bad]="errorCount() > 0" [class.warn]="!errorCount() && warningCount() > 0" (click)="toggleValidationDrawer()">
          <app-icon [name]="validationIcon()" /> {{ validationText() }}
        </button>
        <span class="grow"></span>

        @if (!readOnly() && dirty()) {
          <span class="unsaved">Unsaved changes</span>
        }
        <div class="menu-wrap">
          <button type="button" class="btn-icon" aria-label="More actions" title="More actions" aria-haspopup="menu" [attr.aria-expanded]="openMenu() === 'more'" (click)="toggleMenu('more', $event)">
            <app-icon name="more" />
          </button>
          @if (openMenu() === 'more') {
            <div class="menu right" role="menu">
              <button type="button" role="menuitem" (click)="testInSimulator()"><app-icon name="play" /> Try in simulator</button>
              <button type="button" role="menuitem" (click)="showSchemaModal.set(true)"><app-icon name="audit" /> Outline</button>
              <button type="button" role="menuitem" (click)="showJsonModal.set(true)"><app-icon name="code" /> {{ readOnly() ? 'View JSON' : 'View or import JSON' }}</button>
              <button type="button" role="menuitem" (click)="exportJson()"><app-icon name="exports" /> Export JSON</button>
              @if (!readOnly()) {
                <hr />
                <p>Replace with a template</p>
                <button type="button" role="menuitem" (click)="loadPartnerOnboardingTemplate()"><app-icon name="layers" /> Partner onboarding</button>
                <button type="button" role="menuitem" (click)="loadSimpleApprovalTemplate()"><app-icon name="layers" /> Simple approval</button>
                <button type="button" role="menuitem" (click)="loadPaymentWorkflowTemplate()"><app-icon name="layers" /> Merchant and payment verification</button>
              }
              @if (definition() && !isRetired() && !compact()) {
                <hr />
                <button type="button" role="menuitem" class="danger" (click)="openInactivateModal()"><app-icon name="ban" /> Retire this version</button>
              }
            </div>
          }
        </div>

        @if (!compact()) {
          @if (locked()) {
            <button type="button" class="btn btn-primary btn-sm" [disabled]="saving()" (click)="createNewVersion()">
              @if (saving()) {
                <span class="spinner"></span>
              }
              New version
            </button>
          } @else {
            <button type="button" class="btn btn-secondary btn-sm" [disabled]="saving() || publishing()" (click)="saveDraft()">
              @if (saving()) {
                <span class="spinner"></span>
              }
              Save draft
            </button>
            <button type="button" class="btn btn-primary btn-sm" [disabled]="saving() || publishing()" (click)="publish()">
              @if (publishing()) {
                <span class="spinner"></span>
              }
              Publish
            </button>
          }
        }
      }
    </header>

    @if (workflowConfig()) {
      @if (locked()) {
        <p class="strip"><app-icon name="lock" [size]="14" /> {{ isRetired() ? 'This version is retired' : 'This version is published' }}, so it can't be changed.{{ compact() ? '' : ' Create a new version to edit it.' }}</p>
      } @else if (compact()) {
        <p class="strip"><app-icon name="eye" [size]="14" /> View only. Use a larger screen to edit.</p>
      }

      <div class="workspace">
        @if (!readOnly()) {
          <app-state-palette [class.collapsed]="isPaletteCollapsed()" (collapse)="togglePaletteCollapse()" (addState)="addState($event)" />
        }

        <section class="stage" aria-label="Canvas">
          <app-workflow-canvas
            [workflowConfig]="workflowConfig()"
            [selectedState]="selectedState()"
            [selectedTransition]="selectedTransition()"
            [zoom]="canvasZoom()"
            [showGrid]="showGrid()"
            [readOnly]="readOnly()"
            (stateSelected)="selectState($event)"
            (transitionSelected)="selectTransition($event)"
            (selectionCleared)="clearSelection()"
            (stateMoved)="onWorkflowModified()"
            (connect)="connectStates($event.from, $event.to)"
            (addState)="addState($event)"
            (deleteState)="deleteState($event)"
            (duplicateState)="duplicateState($event)"
            (renameState)="openRenameModal($event)"
            (deleteTransition)="deleteTransition($event)"
            (autoAlign)="autoAlignStates()"
          />

          @if (!readOnly() && isPaletteCollapsed()) {
            <button type="button" class="btn btn-secondary btn-sm btn-expand-palette-dock" title="Show the state list (Ctrl+B)" (click)="togglePaletteCollapse()">
              <app-icon name="plus" /> Add a state
            </button>
          }

          @if (!workflowConfig()?.states?.length) {
            <div class="blank">
              <app-empty-state title="No states yet" description="Add a state from the list on the left, or start from a template.">
                @if (!readOnly()) {
                  <button type="button" class="btn btn-secondary" (click)="loadPartnerOnboardingTemplate()">Use the partner onboarding template</button>
                }
              </app-empty-state>
            </div>
          }

          <app-canvas-toolbar
            [canUndo]="canUndo()"
            [canRedo]="canRedo()"
            [zoom]="canvasZoom()"
            [showGrid]="showGrid()"
            [isFullscreen]="isFullscreen()"
            [readOnly]="readOnly()"
            (undo)="undo()"
            (redo)="redo()"
            (arrange)="autoAlignStates()"
            (zoomIn)="zoomIn()"
            (zoomOut)="zoomOut()"
            (resetZoom)="resetZoom()"
            (fitToScreen)="fitToScreen()"
            (toggleGrid)="toggleGrid()"
            (toggleFullScreen)="toggleFullScreen()"
          />
        </section>

        @if (selectedTransition(); as transition) {
          <aside class="inspector" [class.fullscreen-floating-drawer]="isFullscreen()" aria-label="Transition settings">
            <app-transition-configuration
              [transition]="transition"
              [workflowConfig]="workflowConfig()"
              [readOnly]="readOnly()"
              (modified)="onWorkflowModified()"
              (deleteTransition)="deleteTransition($event)"
              (closePanel)="clearSelection()"
            />
          </aside>
        } @else if (selectedState(); as state) {
          <aside class="inspector" [class.fullscreen-floating-drawer]="isFullscreen()" aria-label="State settings">
            <app-state-configuration
              [state]="state"
              [workflowConfig]="workflowConfig()"
              [readOnly]="readOnly()"
              (modified)="onWorkflowModified()"
              (rename)="renameState($event.state, $event.state.stateName, $event.code)"
              (connect)="connectStates($event.from, $event.to)"
              (selectTransition)="selectTransition($event)"
              (duplicate)="duplicateState($event)"
              (remove)="deleteState($event)"
              (closePanel)="clearSelection()"
            />
          </aside>
        }
      </div>
    } @else if (loadError()) {
      <app-empty-state title="This workflow could not be opened" [description]="loadError()">
        <button type="button" class="btn btn-secondary" (click)="retryLoad()"><app-icon name="refresh" /> Try again</button>
      </app-empty-state>
    } @else {
      <p class="loading" role="status"><span class="spinner"></span> Opening workflow</p>
    }

    @if (showJsonModal()) {
      <app-workflow-json-modal
        [workflowConfig]="workflowConfig()"
        [readOnly]="readOnly()"
        (apply)="importConfig($event)"
        (download)="exportJson()"
        (close)="showJsonModal.set(false)"
      />
    }
    @if (showSchemaModal()) {
      <app-workflow-schema-modal [workflowConfig]="workflowConfig()" (close)="showSchemaModal.set(false)" />
    }

    <app-modal [isOpen]="showRenameModal()" title="Rename state" maxWidth="440px" (close)="showRenameModal.set(false)">
      <div class="rename">
        <div class="form-group">
          <label class="form-label" for="renameName">Name</label>
          <input id="renameName" class="form-control" [(ngModel)]="renameNewName" />
        </div>
        <div class="form-group">
          <label class="form-label" for="renameCode">Code<span class="required">*</span></label>
          <input id="renameCode" class="form-control font-mono" [class.is-invalid]="renameError()" [(ngModel)]="renameNewCode" (ngModelChange)="renameError.set('')" (keydown.enter)="confirmRename()" />
          @if (renameError()) {
            <span class="form-error">{{ renameError() }}</span>
          } @else {
            <span class="form-hint">Transitions that use this code are updated too.</span>
          }
        </div>
      </div>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="showRenameModal.set(false)">Cancel</button>
        <button type="button" class="btn btn-primary" (click)="confirmRename()">Rename state</button>
      </ng-container>
    </app-modal>

    <app-confirm-dialog
      [isOpen]="showInactivateModal()"
      title="Retire this version?"
      [message]="'No new runs can start on version ' + (definition()?.version ?? '') + ' of ' + (workflowConfig()?.workflowName ?? '') + '. Its history is kept.'"
      confirmText="Retire version"
      [isDanger]="true"
      [loading]="inactivating()"
      (confirm)="confirmInactivate()"
      (cancel)="showInactivateModal.set(false)"
    />

    <app-confirm-dialog
      [isOpen]="!!pendingVersion()"
      title="Discard unsaved changes?"
      message="Opening another version loses the changes you have not saved."
      confirmText="Discard changes"
      cancelText="Keep editing"
      [isDanger]="true"
      (confirm)="openVersion(pendingVersion()!)"
      (cancel)="pendingVersion.set(null)"
    />

    <app-drawer [isOpen]="showValidationDrawer()" title="Validation" (close)="showValidationDrawer.set(false)">
      @if (validationFailed()) {
        <p class="notice notice-danger">The workflow could not be checked. The service did not answer.</p>
        <button type="button" class="btn btn-secondary retry" (click)="runValidation()"><app-icon name="refresh" /> Check again</button>
      } @else if (validation(); as result) {
        @if (result.valid && !warningCount()) {
          <p class="notice notice-success">No problems found. This workflow can be published.</p>
        }
        @if (errorCount()) {
          <h4>Fix before publishing</h4>
          <ul>
            @for (e of result.errors; track $index) {
              <li><app-icon name="x-circle" class="bad" /> {{ e }}</li>
            }
          </ul>
        }
        @if (warningCount()) {
          <h4>Worth checking</h4>
          <ul>
            @for (w of result.warnings; track $index) {
              <li><app-icon name="alert" class="warn" /> {{ w }}</li>
            }
          </ul>
        }
      } @else {
        <p><span class="spinner"></span> Checking</p>
      }
    </app-drawer>
  `,
  styles: [
    `
      /* The designer fills everything below the top bar, so the shell's page margins go. */
      ::ng-deep .main-wrapper .page-viewport:has(app-workflow-designer) { padding: 0; }
      ::ng-deep .main-wrapper .container-fluid.page-content:has(app-workflow-designer) { max-width: none; padding: 0; }

      :host { display: flex; flex-direction: column; height: calc(100dvh - var(--navbar-height)); overflow: hidden; }
      :host(.fullscreen) { position: fixed; inset: 0; z-index: 1060; height: auto; background: var(--bg-canvas); }

      header { display: flex; flex: none; align-items: center; gap: var(--space-2); height: 48px; padding: 0 var(--space-4) 0 var(--space-3); border-bottom: 1px solid var(--border-default); background: var(--bg-surface); }
      h1 { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--font-size-md); }
      header app-status-badge, .menu-wrap, header .btn, header .btn-icon { flex: none; }
      .grow { flex: 1; min-width: 0; }
      .check { margin-left: var(--space-1); color: var(--color-success); }
      .bad { color: var(--color-danger); }
      .warn { color: var(--color-warning); }
      .unsaved { font-size: var(--font-size-sm); color: var(--text-muted); white-space: nowrap; }

      .menu-wrap { position: relative; }
      .menu { position: absolute; top: calc(100% + 4px); z-index: 30; min-width: 240px; max-height: 70vh; overflow-y: auto; padding: var(--space-1); border: 1px solid var(--border-default); border-radius: var(--radius-lg); background: var(--bg-surface-elevated); box-shadow: var(--shadow-lg); }
      .menu.left { left: 0; }
      .menu.right { right: 0; }
      .menu button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 34px; padding: 6px 10px; border: 0; border-radius: var(--radius-sm); background: none; color: var(--text-primary); font: inherit; text-align: left; white-space: nowrap; cursor: pointer; }
      .menu button:hover, .menu button.current { background: var(--bg-surface-hover); }
      .menu button.current { font-weight: 600; }
      .menu button > app-icon { color: var(--text-muted); }
      .menu .danger, .menu .danger > app-icon { color: var(--color-danger); }
      .menu p { margin: 0; padding: 6px 10px; font-size: var(--font-size-xs); color: var(--text-muted); }
      .menu hr { height: 1px; margin: var(--space-1) 0; border: 0; background: var(--border-subtle); }

      .strip { max-width: none; display: flex; flex: none; align-items: center; gap: var(--space-2); margin: 0; padding: 6px var(--space-4); border-bottom: 1px solid var(--border-default); background: var(--bg-subtle); color: var(--text-secondary); font-size: var(--font-size-sm); }
      .workspace { position: relative; display: flex; flex: 1; min-height: 0; }
      .stage { position: relative; display: flex; flex: 1; min-width: 0; }
      app-workflow-canvas { flex: 1; }
      app-canvas-toolbar { position: absolute; left: var(--space-4); bottom: var(--space-4); }
      .btn-expand-palette-dock { position: absolute; top: var(--space-3); left: var(--space-3); }
      .blank { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
      .blank button { pointer-events: auto; }
      .inspector { flex: none; width: 320px; border-left: 1px solid var(--border-default); background: var(--bg-surface); }
      .inspector.fullscreen-floating-drawer { position: absolute; inset: 0 0 0 auto; box-shadow: var(--shadow-lg); }

      .loading { display: flex; align-items: center; justify-content: center; gap: var(--space-2); flex: 1; color: var(--text-muted); }
      .form-control.font-mono { font-family: var(--font-mono); }
      .rename { display: flex; flex-direction: column; gap: var(--space-4); }
      .retry { margin-top: var(--space-4); }
      app-drawer h4 { font-size: var(--font-size-base); font-weight: 600; }
      app-drawer ul { margin: var(--space-2) 0 var(--space-6); padding: 0; list-style: none; }
      app-drawer li { display: flex; gap: var(--space-2); padding: var(--space-2) 0; border-top: 1px solid var(--border-subtle); overflow-wrap: anywhere; }

      @media (max-width: 767px) {
        header { gap: var(--space-1); padding: 0 var(--space-2); }
        header .check { padding: 0 6px; }
        .menu.left { left: auto; right: -80px; }
        .inspector, .inspector.fullscreen-floating-drawer { position: absolute; inset: auto 0 0; z-index: 5; width: auto; height: 60%; border-left: 0; border-top: 1px solid var(--border-default); box-shadow: var(--shadow-lg); }
      }
    `,
  ],
})
export class WorkflowDesignerComponent implements OnInit {
  private readonly workflowService = inject(WorkflowService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly injector = inject(Injector);
  private readonly canvas = viewChild(WorkflowCanvasComponent);

  readonly definition = signal<WorkflowDefinitionDetail | null>(null);
  readonly workflowConfig = signal<WorkflowConfig | null>(null);
  readonly selectedState = signal<StateConfig | null>(null);
  readonly selectedTransition = signal<TransitionConfig | null>(null);
  readonly versions = signal<WorkflowDefinitionSummary[]>([]);
  readonly loadError = signal<string>('');
  private requestedId = '';

  readonly validation = signal<WorkflowValidationResult | null>(null);
  readonly validationFailed = signal<boolean>(false);
  private validationRun = 0;
  readonly errorCount = computed(() => this.validation()?.errors?.length ?? 0);
  readonly warningCount = computed(() => this.validation()?.warnings?.length ?? 0);

  readonly openMenu = signal<'version' | 'more' | null>(null);
  readonly isFullscreen = signal<boolean>(false);
  readonly isPaletteCollapsed = signal<boolean>(false);
  readonly canvasZoom = signal<number>(1);
  readonly showGrid = signal<boolean>(true);
  readonly showJsonModal = signal<boolean>(false);
  readonly showSchemaModal = signal<boolean>(false);
  readonly showValidationDrawer = signal<boolean>(false);
  readonly showRenameModal = signal<boolean>(false);
  readonly showInactivateModal = signal<boolean>(false);
  readonly pendingVersion = signal<WorkflowDefinitionSummary | null>(null);

  readonly saving = signal<boolean>(false);
  readonly publishing = signal<boolean>(false);
  readonly inactivating = signal<boolean>(false);

  readonly isPublished = computed(() => ['PUBLISHED', 'ACTIVE'].includes(this.definition()?.statusCode?.toUpperCase() ?? ''));
  readonly isRetired = computed(() => this.definition()?.statusCode?.toUpperCase() === 'RETIRED');
  /** The backend rejects changes to these versions, so the canvas does not offer any. */
  readonly locked = computed(() => this.isPublished() || this.isRetired());
  readonly compact = signal<boolean>(false);
  readonly readOnly = computed(() => this.locked() || this.compact());

  private readonly savedJson = signal<string>('');
  readonly dirty = computed(() => JSON.stringify(this.workflowConfig()) !== this.savedJson());

  private renameTarget: StateConfig | null = null;
  renameNewName = '';
  renameNewCode = '';
  readonly renameError = signal<string>('');

  private historyStack: string[] = [];
  readonly historyIndex = signal<number>(-1);
  readonly historyLength = signal<number>(0);
  readonly canUndo = computed(() => this.historyIndex() > 0);
  readonly canRedo = computed(() => this.historyIndex() < this.historyLength() - 1);

  constructor() {
    const small = window.matchMedia?.('(max-width: 767px)');
    if (small) {
      const update = (): void => this.compact.set(small.matches);
      update();
      small.addEventListener?.('change', update);
      inject(DestroyRef).onDestroy(() => small.removeEventListener?.('change', update));
    }
  }

  ngOnInit(): void {
    const refId = this.route.snapshot.paramMap.get('referenceId');
    if (refId && refId !== 'new') this.loadDefinition(refId);
    else this.loadPartnerOnboardingTemplate();
  }

  // Loading and versions

  loadDefinition(refId: string): void {
    this.requestedId = refId;
    this.loadError.set('');
    this.workflowConfig.set(null);
    this.workflowService.getDefinition({ referenceId: refId }).subscribe({
      next: def => {
        let config = def.configuration;
        if (typeof config === 'string') {
          try {
            config = JSON.parse(config);
          } catch {
            this.loadError.set('Its saved definition is not valid JSON.');
            return;
          }
        }
        config ??= { workflowCode: def.workflowCode, workflowName: def.workflowName, initialState: '', states: [] };
        config.states ??= [];
        this.prepare(config);

        this.definition.set(def);
        this.clearSelection();
        this.workflowConfig.set(config);
        this.savedJson.set(JSON.stringify(config));
        this.resetHistory();
        this.runValidation();
        this.showFromStart();
        this.loadVersions(def.workflowCode);
      },
      error: err => this.loadError.set(err?.error?.message || 'The workflow service did not answer. Try again in a moment.'),
    });
  }

  retryLoad(): void {
    this.loadDefinition(this.requestedId);
  }

  loadVersions(workflowCode: string): void {
    this.workflowService.getVersions({ workflowCode }).subscribe({
      next: list => this.versions.set(list ?? []),
      error: () => this.versions.set([]),
    });
  }

  selectVersion(version: WorkflowDefinitionSummary): void {
    if (version.referenceId === this.definition()?.referenceId) return;
    if (this.dirty() && !this.readOnly()) this.pendingVersion.set(version);
    else this.openVersion(version);
  }

  openVersion(version: { referenceId: string }): void {
    this.pendingVersion.set(null);
    this.location.replaceState(`/workflow/designer/${version.referenceId}`);
    this.loadDefinition(version.referenceId);
  }

  createNewVersion(): void {
    const def = this.definition();
    if (!def) return;
    this.saving.set(true);
    this.workflowService.createVersion({ workflowCode: def.workflowCode, referenceId: def.referenceId, actor: 'ADMIN' }).subscribe({
      next: created => {
        this.saving.set(false);
        this.notifications.success(`Version ${created.version} created as a draft`);
        this.openVersion(created);
      },
      error: err => {
        this.saving.set(false);
        this.notifications.error(err?.error?.message || 'The new version could not be created');
      },
    });
  }

  // Saving and publishing

  saveDraft(onSaved?: (saved: WorkflowDefinitionDetail) => void): void {
    if (this.isPublished()) {
      if (confirm('A published version cannot be changed. Create a new draft version instead?')) this.createNewVersion();
      return;
    }
    const config = this.workflowConfig();
    if (!config) return;

    const sent = JSON.stringify(config);
    const isNew = !this.definition();
    this.saving.set(true);
    this.workflowService
      .saveDefinition({
        referenceId: this.definition()?.referenceId,
        workflowCode: config.workflowCode,
        workflowName: config.workflowName,
        description: config.description,
        configuration: config,
        actor: 'ADMIN',
      })
      .subscribe({
        next: saved => {
          this.saving.set(false);
          this.definition.set(saved);
          this.savedJson.set(sent);
          if (isNew) this.location.replaceState(`/workflow/designer/${saved.referenceId}`);
          this.loadVersions(saved.workflowCode);
          if (onSaved) onSaved(saved);
          else this.notifications.success('Draft saved');
        },
        error: err => {
          this.saving.set(false);
          this.notifications.error(err?.error?.message || 'The draft could not be saved');
        },
      });
  }

  /** The backend publishes what is stored, so unsaved changes are saved first. */
  publish(): void {
    const def = this.definition();
    if (!def || this.dirty()) this.saveDraft(saved => this.publishSaved(saved));
    else this.publishSaved(def);
  }

  private publishSaved(def: WorkflowDefinitionDetail): void {
    this.publishing.set(true);
    this.workflowService.publishDefinition({ referenceId: def.referenceId, actor: 'ADMIN' }).subscribe({
      next: published => {
        this.publishing.set(false);
        this.definition.set(published);
        this.showValidationDrawer.set(false);
        this.notifications.success(`Version ${published.version} published`);
        this.loadVersions(published.workflowCode);
      },
      error: err => {
        this.publishing.set(false);
        this.notifications.error(err?.error?.message || 'The workflow could not be published');
        this.runValidation();
        this.showValidationDrawer.set(true);
      },
    });
  }

  openInactivateModal(): void {
    this.showInactivateModal.set(true);
  }

  confirmInactivate(): void {
    const def = this.definition();
    if (!def) return;
    this.inactivating.set(true);
    this.workflowService
      .deleteDefinition({
        referenceId: def.referenceId,
        workflowCode: def.workflowCode,
        version: def.version,
        actor: 'ADMIN',
        reason: 'Inactivated from Workflow Designer',
      })
      .subscribe({
        next: updated => {
          this.inactivating.set(false);
          this.showInactivateModal.set(false);
          this.definition.set(updated);
          this.notifications.success(`Version ${def.version} retired`);
          this.loadVersions(def.workflowCode);
        },
        error: err => {
          this.inactivating.set(false);
          this.notifications.error(err?.error?.message || 'The version could not be retired');
        },
      });
  }

  // Validation

  runValidation(): void {
    const config = this.workflowConfig();
    if (!config) return;
    const run = ++this.validationRun;
    this.workflowService.validateDefinition({ configuration: config }).subscribe({
      next: result => {
        if (run !== this.validationRun) return;
        this.validationFailed.set(false);
        this.validation.set(result);
      },
      error: () => {
        if (run !== this.validationRun) return;
        this.validation.set(null);
        this.validationFailed.set(true);
      },
    });
  }

  toggleValidationDrawer(): void {
    this.runValidation();
    this.showValidationDrawer.update(open => !open);
  }

  validationText(): string {
    const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
    if (this.validationFailed()) return 'Not checked';
    if (!this.validation()) return 'Checking';
    if (this.errorCount()) return count(this.errorCount(), 'error');
    if (this.warningCount()) return count(this.warningCount(), 'warning');
    return 'Valid';
  }

  validationIcon(): string {
    if (this.validationFailed()) return 'info';
    if (this.errorCount()) return 'x-circle';
    return this.warningCount() ? 'alert' : 'check-circle';
  }

  // Selection

  selectState(state: StateConfig): void {
    this.selectedState.set(state);
    this.selectedTransition.set(null);
  }

  selectTransition(transition: TransitionConfig): void {
    this.selectedTransition.set(transition);
    this.selectedState.set(null);
  }

  clearSelection(): void {
    this.selectedState.set(null);
    this.selectedTransition.set(null);
  }

  // Editing. States are changed in place, then the config gets a new reference and a history entry.

  onWorkflowModified(): void {
    const config = this.workflowConfig();
    if (!config) return;
    this.workflowConfig.set({ ...config, states: [...config.states] });
    this.pushHistory();
    this.runValidation();
  }

  addState(type: StateType): void {
    const config = this.workflowConfig();
    if (!config || this.readOnly()) return;

    let n = config.states.length + 1;
    while (config.states.some(s => s.stateCode === `${type}_STATE_${n}`)) n++;
    const isTerminal = type.startsWith('TERMINAL');
    const state: StateConfig = {
      stateCode: `${type}_STATE_${n}`,
      stateName: `New ${STATE_TYPES[type].label.toLowerCase()}`,
      stateType: type,
      fields: type === 'INPUT' ? [{ fieldCode: `f_${n}`, fieldName: 'Input Field', fieldType: 'TEXT', required: false }] : [],
      actions: isTerminal ? [] : [{ actionCode: 'PROCEED', actionName: 'Proceed', actionType: 'PRIMARY' }],
      transitions: [],
    };
    const centre = this.canvas()?.visibleCentre() ?? { x: 40, y: 40 };
    const spot = freeSpot(config.states, Math.max(8, centre.x), Math.max(8, centre.y));
    placeAt(state, spot.x, spot.y);

    config.states.push(state);
    if (type === 'INITIAL' && !config.initialState) config.initialState = state.stateCode;
    this.selectState(state);
    this.onWorkflowModified();
  }

  duplicateState(source: StateConfig): void {
    const config = this.workflowConfig();
    if (!config) return;

    const base = `${source.stateCode}_COPY`;
    let code = base;
    for (let n = 2; config.states.some(s => s.stateCode === code); n++) code = `${base}_${n}`;

    const copy: StateConfig = JSON.parse(JSON.stringify(source));
    copy.stateCode = code;
    copy.stateName = `${source.stateName} (Copy)`;
    for (const t of copy.transitions ?? []) {
      t.fromState = code;
      t.transitionCode = `T_${code}_${t.toState}`;
    }
    const spot = freeSpot(config.states, (source.layout?.x ?? 40) + 40, (source.layout?.y ?? 40) + 84);
    placeAt(copy, spot.x, spot.y);

    config.states.push(copy);
    this.selectState(copy);
    this.onWorkflowModified();
  }

  openRenameModal(state: StateConfig): void {
    this.renameTarget = state;
    this.renameNewName = state.stateName;
    this.renameNewCode = state.stateCode;
    this.renameError.set('');
    this.showRenameModal.set(true);
  }

  confirmRename(): void {
    if (!this.renameTarget) return;
    const code = this.renameNewCode.trim().toUpperCase().replace(/\s+/g, '_');
    if (!code) {
      this.renameError.set('Enter a code.');
      return;
    }
    if (this.workflowConfig()?.states.some(s => s !== this.renameTarget && s.stateCode.toUpperCase() === code)) {
      this.renameError.set(`Another state already uses ${code}.`);
      return;
    }
    this.renameState(this.renameTarget, this.renameNewName.trim() || code, code);
    this.showRenameModal.set(false);
  }

  /** Changes a state's name and code, and everything in the workflow that refers to the old code. */
  renameState(state: StateConfig, name: string, code: string): void {
    const config = this.workflowConfig();
    if (!config) return;
    const old = state.stateCode;
    const swap = (value?: string): string | undefined => (value === old ? code : value);

    state.stateCode = code;
    state.stateName = name;
    if (config.initialState === old) config.initialState = code;
    for (const s of config.states) {
      for (const t of s.transitions ?? []) {
        if (t.fromState === old) t.fromState = code;
        if (t.toState === old) t.toState = code;
      }
      for (const a of s.actions ?? []) a.targetState = swap(a.targetState);
      if (s.failurePolicy) {
        s.failurePolicy.businessFailure = swap(s.failurePolicy.businessFailure);
        s.failurePolicy.technicalFailure = swap(s.failurePolicy.technicalFailure);
        s.failurePolicy.retryExhausted = swap(s.failurePolicy.retryExhausted);
      }
    }
    this.onWorkflowModified();
  }

  deleteState(state: StateConfig): void {
    const config = this.workflowConfig();
    if (!config) return;

    config.states = config.states.filter(s => s !== state);
    for (const s of config.states) {
      s.transitions = s.transitions?.filter(t => t.toState !== state.stateCode);
    }
    if (config.initialState === state.stateCode) config.initialState = config.states[0]?.stateCode ?? '';
    this.clearSelection();
    this.onWorkflowModified();
  }

  connectStates(from: StateConfig, to: StateConfig): void {
    from.transitions ??= [];
    const existing = from.transitions.find(t => t.toState === to.stateCode);
    if (existing) {
      this.selectTransition(existing);
      this.notifications.info(`${from.stateName} already goes to ${to.stateName}`, 'Already connected');
      return;
    }

    let actionCode = '*';
    if (from.stateType === 'DECISION') {
      actionCode = from.transitions.length === 0 ? 'Yes' : 'No';
    } else if (['INPUT', 'HUMAN_REVIEW', 'WAIT'].includes(from.stateType)) {
      const free = from.actions?.find(a => !from.transitions!.some(t => t.actionCode === a.actionCode));
      actionCode = free?.actionCode ?? 'NEXT';
    }

    const transition: TransitionConfig = {
      transitionCode: `T_${from.stateCode}_${to.stateCode}`,
      fromState: from.stateCode,
      toState: to.stateCode,
      actionCode,
      priority: from.transitions.length + 1,
      condition: { conditionType: 'ALWAYS_TRUE' },
    };
    from.transitions.push(transition);
    this.selectTransition(transition);
    this.onWorkflowModified();
  }

  deleteTransition(transition: TransitionConfig): void {
    const config = this.workflowConfig();
    if (!config) return;
    for (const s of config.states) s.transitions = s.transitions?.filter(t => t !== transition);
    this.clearSelection();
    this.onWorkflowModified();
  }

  autoAlignStates(): void {
    const config = this.workflowConfig();
    if (!config) return;
    arrangeStates(config.states, config.initialState);
    this.onWorkflowModified();
    this.showFromStart();
  }

  // Templates, import and export

  loadPartnerOnboardingTemplate(): void {
    this.replaceConfig(partnerOnboardingTemplate());
  }

  loadSimpleApprovalTemplate(): void {
    this.replaceConfig(simpleApprovalTemplate());
  }

  loadPaymentWorkflowTemplate(): void {
    this.replaceConfig(merchantVerificationTemplate());
  }

  importConfig(config: WorkflowConfig): void {
    this.showJsonModal.set(false);
    this.replaceConfig(config, config.workflowName);
    this.notifications.success('JSON applied. Save the draft to keep it.');
  }

  /** A saved workflow keeps its own code (and name, unless given), and the replacement can be undone. */
  private replaceConfig(config: WorkflowConfig, name?: string): void {
    const current = this.workflowConfig();
    const def = this.definition();
    if (def && current) {
      config.workflowCode = def.workflowCode;
      config.workflowName = name || current.workflowName;
      config.version = current.version;
    }
    this.prepare(config);
    this.clearSelection();
    this.workflowConfig.set(config);
    if (current) this.pushHistory();
    else this.resetHistory();
    this.runValidation();
    this.showFromStart();
  }

  exportJson(): void {
    const config = this.workflowConfig();
    if (!config) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${config.workflowCode.toLowerCase()}-config.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  testInSimulator(): void {
    this.router.navigate(['/workflows/simulator'], { queryParams: { workflowCode: this.workflowConfig()?.workflowCode } });
  }

  /** Fills in what the canvas relies on: a source on every transition and a position on every state. */
  private prepare(config: WorkflowConfig): void {
    for (const s of config.states) for (const t of s.transitions ?? []) t.fromState ||= s.stateCode;
    if (needsArranging(config.states)) arrangeStates(config.states, config.initialState);
  }

  // Undo and redo

  undo(): void {
    if (this.canUndo()) this.restore(this.historyIndex() - 1);
  }

  redo(): void {
    if (this.canRedo()) this.restore(this.historyIndex() + 1);
  }

  private restore(index: number): void {
    this.historyIndex.set(index);
    const config: WorkflowConfig = JSON.parse(this.historyStack[index]);
    const stateCode = this.selectedState()?.stateCode;
    const transition = this.selectedTransition();
    this.workflowConfig.set(config);
    this.selectedState.set(config.states.find(s => s.stateCode === stateCode) ?? null);
    this.selectedTransition.set(
      (transition &&
        config.states
          .find(s => s.stateCode === transition.fromState)
          ?.transitions?.find(t => t.transitionCode === transition.transitionCode)) ||
        null,
    );
    this.runValidation();
  }

  private pushHistory(): void {
    this.historyStack = [...this.historyStack.slice(0, this.historyIndex() + 1), JSON.stringify(this.workflowConfig())].slice(-MAX_HISTORY);
    this.historyIndex.set(this.historyStack.length - 1);
    this.historyLength.set(this.historyStack.length);
  }

  private resetHistory(): void {
    this.historyStack = [JSON.stringify(this.workflowConfig())];
    this.historyIndex.set(0);
    this.historyLength.set(1);
  }

  // View

  togglePaletteCollapse(): void {
    this.isPaletteCollapsed.update(c => !c);
  }

  toggleGrid(): void {
    this.showGrid.update(g => !g);
  }

  toggleFullScreen(): void {
    this.isFullscreen.update(f => !f);
  }

  toggleMenu(menu: 'version' | 'more', event: Event): void {
    event.stopPropagation();
    this.openMenu.update(open => (open === menu ? null : menu));
  }

  zoomIn(): void {
    this.canvasZoom.update(z => Math.min(2, +(z + 0.1).toFixed(1)));
  }

  zoomOut(): void {
    this.canvasZoom.update(z => Math.max(0.3, +(z - 0.1).toFixed(1)));
  }

  resetZoom(): void {
    this.canvasZoom.set(1);
  }

  fitToScreen(): void {
    this.canvasZoom.set(this.canvas()?.fitZoom() ?? 0.9);
    this.canvas()?.scrollToStart();
  }

  private showFromStart(): void {
    afterNextRender(
      () => {
        const fit = this.canvas()?.fitZoom();
        if (fit) this.canvasZoom.set(Math.max(MIN_OPENING_ZOOM, fit));
        this.canvas()?.scrollToStart();
      },
      { injector: this.injector },
    );
  }

  /** Ctrl+B, Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z, and Escape. Text boxes keep their own undo; dialogs handle Escape. */
  handleKeyboardShortcuts(event: KeyboardEvent): void {
    if (document.querySelector('[role="dialog"]')) return;
    if (event.key === 'Escape') {
      if (this.openMenu()) this.openMenu.set(null);
      else if (this.isFullscreen()) this.isFullscreen.set(false);
      return;
    }
    if (!(event.ctrlKey || event.metaKey) || this.readOnly()) return;
    const key = event.key.toLowerCase();
    if (key === 'b') {
      event.preventDefault();
      this.togglePaletteCollapse();
      return;
    }
    if ((event.target as HTMLElement)?.closest?.('input, textarea, select')) return;
    if (key === 'z' || key === 'y') {
      event.preventDefault();
      if (key === 'y' || event.shiftKey) this.redo();
      else this.undo();
    }
  }
}
