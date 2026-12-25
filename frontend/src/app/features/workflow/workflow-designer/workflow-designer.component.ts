import { Component, OnInit, inject, signal, computed, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { WorkflowService } from '../services/workflow.service';
import {
  StateConfig,
  StateType,
  TransitionConfig,
  WorkflowConfig,
  WorkflowDefinitionDetail,
  WorkflowDefinitionSummary,
  WorkflowValidationResult
} from '../models/workflow.models';
import { StatePaletteComponent } from './components/state-palette/state-palette.component';
import { CanvasToolbarComponent } from './components/canvas-toolbar/canvas-toolbar.component';
import { WorkflowCanvasComponent } from './components/workflow-canvas/workflow-canvas.component';
import { StateConfigurationComponent } from './components/state-configuration/state-configuration.component';
import { TransitionConfigurationComponent } from './components/transition-configuration/transition-configuration.component';
import { WorkflowJsonModalComponent } from './components/workflow-json-modal/workflow-json-modal.component';
import { WorkflowSchemaModalComponent } from './components/workflow-schema-modal/workflow-schema-modal.component';

@Component({
  selector: 'app-workflow-designer',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    StatePaletteComponent,
    CanvasToolbarComponent,
    WorkflowCanvasComponent,
    StateConfigurationComponent,
    TransitionConfigurationComponent,
    WorkflowJsonModalComponent,
    WorkflowSchemaModalComponent
  ],
  template: `
    <div class="designer-container" [class.is-fullscreen]="isFullscreen()">
      <!-- 1. Top Header Bar (Hidden in Full Screen) -->
      @if (!isFullscreen()) {
        <header class="designer-header">
          <div class="header-left">
            <button class="btn-back" routerLink="/workflows" title="Back to Workflow Catalog">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="icon-svg">
                <line x1="19" y1="12" x2="5" y2="12"/>
                <polyline points="12 19 5 12 12 5"/>
              </svg>
            </button>
            <div class="title-section">
              <h1 class="workflow-name-title">{{ workflowConfig()?.workflowName || 'Partner Onboarding' }}</h1>
              <span class="status-pill" [ngClass]="'status-' + (definition()?.statusCode?.toLowerCase() || 'draft')">
                {{ definition()?.statusCode || 'DRAFT' }}
              </span>
              <div class="version-menu-wrap">
                <button type="button" class="version-dropdown-pill" (click)="toggleVersionMenu($event)" title="Switch workflow version">
                  <span>v{{ definition()?.version || 1 }}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="chevron-sm">
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>
                @if (showVersionMenu()) {
                  <div class="version-dropdown-menu" (click)="$event.stopPropagation()">
                    <div class="version-menu-header">Workflow Versions</div>
                    @for (v of versions(); track v.version) {
                      <button type="button" class="version-item-btn" [class.selected]="v.version === definition()?.version" (click)="selectVersion(v)">
                        <div class="version-item-title">
                          <span class="v-num">Version {{ v.version }}</span>
                          <span class="v-badge" [ngClass]="'status-' + (v.statusCode.toLowerCase() || 'draft')">{{ v.statusCode }}</span>
                        </div>
                        <div class="version-item-meta">{{ v.updatedAt | date:'mediumDate' }}</div>
                      </button>
                    }
                    <div class="version-menu-footer">
                      <button type="button" class="btn-create-version-menu" (click)="createNewVersion()">
                        + Create New Version
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>

          <div class="header-right">
            <!-- Template Selector Dropdown -->
            <div class="template-menu-wrap">
              <button class="btn-hdr btn-template" (click)="toggleTemplateMenu($event)" title="Choose a workflow starter template">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-hdr-icon">
                  <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                  <polyline points="2 17 12 22 22 17"/>
                  <polyline points="2 12 12 17 22 12"/>
                </svg>
                <span>Templates</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="chevron-sm">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>

              @if (showTemplateMenu()) {
                <div class="template-dropdown-menu" (click)="$event.stopPropagation()">
                  <div class="template-menu-header">Workflow Starter Templates</div>
                  <button class="template-item-btn" (click)="loadPartnerOnboardingTemplate()">
                    <div class="template-item-title">🚀 Partner Onboarding (Full KYC Flow)</div>
                    <div class="template-item-desc">12 states, parallel KYC tasks (PAN, GST, Aadhaar), decision branching, and approvals</div>
                  </button>
                  <button class="template-item-btn" (click)="loadSimpleApprovalTemplate()">
                    <div class="template-item-title">⚡ Simple 3-Step Approval Flow</div>
                    <div class="template-item-desc">Input Details &rarr; Compliance Review &rarr; Auto-Activation</div>
                  </button>
                  <button class="template-item-btn" (click)="loadPaymentWorkflowTemplate()">
                    <div class="template-item-title">💳 Merchant & Payment Verification</div>
                    <div class="template-item-desc">Bank Details &rarr; Micro-Deposit Check &rarr; Active</div>
                  </button>
                </div>
              }
            </div>

            <!-- New Version (Visible when published/active) -->
            @if (isPublished()) {
              <button class="btn-hdr btn-new-version" (click)="createNewVersion()" [disabled]="saving()" title="Create an editable new draft version from this published workflow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-hdr-icon">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                <span>New Version</span>
              </button>
            }

            <!-- Save Draft -->
            <button class="btn-hdr" (click)="saveDraft()" [disabled]="saving() || isPublished()" [title]="isPublished() ? 'Published versions are immutable. Create a new version to edit.' : 'Save current workflow configuration'">
              @if (saving()) {
                <span class="spinner-sm"></span>
                <span>Saving...</span>
              } @else {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-hdr-icon">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                  <polyline points="17 21 17 13 7 13 7 21"/>
                  <polyline points="7 3 7 8 15 8"/>
                </svg>
                <span>Save</span>
              }
            </button>

            <!-- Validate Integrity -->
            <button class="btn-hdr" (click)="toggleValidationDrawer()" title="Validate graph integrity">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-hdr-icon">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <polyline points="9 12 11 14 15 10"/>
              </svg>
              <span>Validate</span>
              @if (validation() && !validation()?.valid) {
                <span class="badge-err-count">{{ validation()?.errors?.length }}</span>
              }
            </button>

            <!-- Simulator -->
            <button class="btn-hdr" (click)="testInSimulator()" title="Test workflow in simulator">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-hdr-icon">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              <span>Simulate</span>
            </button>

            <!-- Export JSON -->
            <button class="btn-hdr" (click)="exportJson()" title="Download workflow configuration JSON">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-hdr-icon">
                <polyline points="16 18 22 12 16 6"/>
                <polyline points="8 6 2 12 8 18"/>
              </svg>
              <span>Export</span>
            </button>

            <!-- Inactivate Workflow (Soft delete, no data loss) -->
            @if (!isRetired()) {
              <button class="btn-hdr btn-hdr-danger" (click)="openInactivateModal()" title="Inactivate workflow definition (soft delete, preserves data)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-hdr-icon">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
                <span>Inactivate</span>
              </button>
            }

            <!-- Publish to Production -->
            <button class="btn-hdr btn-hdr-primary" (click)="publish()" [disabled]="publishing()" title="Publish to Production">
              @if (publishing()) {
                <span class="spinner-sm"></span>
                <span>Publishing...</span>
              } @else {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-hdr-icon">
                  <line x1="22" y1="2" x2="11" y2="13"/>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
                <span>Publish</span>
              }
            </button>
          </div>
        </header>
      }

      <!-- Full-Screen Compact Title Bar (Only in Full Screen) -->
      @if (isFullscreen()) {
        <div class="fullscreen-top-bar">
          <div class="fs-title-group">
            <button class="fs-btn-exit" (click)="toggleFullScreen()" title="Exit Full Screen">
              &larr; Exit Full Screen
            </button>
            <h2 class="fs-workflow-title">{{ workflowConfig()?.workflowName || 'Partner Onboarding' }}</h2>
            <span class="status-pill status-active">Active</span>
          </div>
        </div>
      }

      <!-- 2. Main Workspace (Spacious Canvas-First Layout) -->
      <div class="designer-workspace" [class.workspace-fullscreen]="isFullscreen()">
        <!-- 2A. Left Panel: State Palette (Collapsible in Normal & Full Screen Mode) -->
        <app-state-palette
          [class.collapsed]="isPaletteCollapsed()"
          (collapse)="togglePaletteCollapse()"
          (addState)="addState($event)"
        ></app-state-palette>

        <!-- 2B. Center Workspace: Workflow Canvas with Compact Floating Toolbar -->
        <section class="canvas-viewport-wrapper">
          <!-- Docked Floating Expand Button (Visible when palette is collapsed) -->
          @if (isPaletteCollapsed()) {
            <button
              class="btn-expand-palette-dock animate-fade-in"
              (click)="togglePaletteCollapse()"
              title="Expand State Palette (Ctrl+B)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="expand-dock-icon">
                <rect x="3" y="3" width="7" height="7"/>
                <rect x="14" y="3" width="7" height="7"/>
                <rect x="14" y="14" width="7" height="7"/>
                <rect x="3" y="14" width="7" height="7"/>
              </svg>
              <span>State Palette</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="chevron-dock-icon">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </button>
          }

          <!-- Published Version Immutability Notice -->
          @if (isPublished()) {
            <div class="published-immutable-banner animate-fade-in">
              <div class="banner-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="banner-lock-icon">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                <span class="banner-text">
                  <strong>Version {{ definition()?.version }} is PUBLISHED (Immutable).</strong>
                  Existing instances are pinned to this version. Create a new draft version to modify states or transitions.
                </span>
              </div>
              <button class="btn-banner-new-version" (click)="createNewVersion()">
                + Create New Version
              </button>
            </div>
          }

          <!-- Floating Compact Canvas Toolbar -->
          <app-canvas-toolbar
            [canUndo]="canUndo()"
            [canRedo]="canRedo()"
            [zoom]="canvasZoom()"
            [showGrid]="showGrid()"
            [isFullscreen]="isFullscreen()"
            [isPaletteCollapsed]="isPaletteCollapsed()"
            (undo)="undo()"
            (redo)="redo()"
            (zoomIn)="zoomIn()"
            (zoomOut)="zoomOut()"
            (resetZoom)="resetZoom()"
            (fitToScreen)="fitToScreen()"
            (toggleGrid)="toggleGrid()"
            (togglePalette)="togglePaletteCollapse()"
            (openJsonView)="showJsonModal.set(true)"
            (openSchemaView)="showSchemaModal.set(true)"
            (toggleFullScreen)="toggleFullScreen()"
          ></app-canvas-toolbar>

          <!-- Visual Flow Canvas -->
          <app-workflow-canvas
            [workflowConfig]="workflowConfig()"
            [selectedState]="selectedState()"
            [selectedTransition]="selectedTransition()"
            [zoom]="canvasZoom()"
            [showGrid]="showGrid()"
            (stateSelected)="selectState($event)"
            (transitionSelected)="selectTransition($event)"
            (stateMoved)="onStateMoved($event)"
            (stateModified)="onWorkflowModified()"
            (addState)="addState($event)"
            (deleteStateReq)="deleteState($event)"
            (duplicateStateReq)="duplicateState($event)"
            (renameStateReq)="openRenameModal($event)"
            (deleteTransitionReq)="deleteTransition($event)"
            (autoAlign)="autoAlignStates()"
            (loadStarterTemplate)="loadPartnerOnboardingTemplate()"
          ></app-workflow-canvas>

          <!-- Full Screen Floating Configuration Drawer (Overlays Canvas on selection) -->
          @if (isFullscreen() && (selectedState() || selectedTransition())) {
            <div class="fullscreen-floating-drawer animate-slide-left">
              @if (selectedTransition()) {
                <app-transition-configuration
                  [transition]="selectedTransition()!"
                  [workflowConfig]="workflowConfig()"
                  (transitionModified)="onWorkflowModified()"
                  (deleteTransition)="deleteTransition($event)"
                  (closePanel)="selectedTransition.set(null)"
                ></app-transition-configuration>
              } @else if (selectedState()) {
                <app-state-configuration
                  [state]="selectedState()!"
                  [workflowConfig]="workflowConfig()"
                  (stateModified)="onWorkflowModified()"
                  (closePanel)="selectedState.set(null)"
                ></app-state-configuration>
              }
            </div>
          }
        </section>

        <!-- 2C. Right Panel: Configuration Panel (Normal Mode) -->
        @if (!isFullscreen()) {
          @if (selectedTransition()) {
            <app-transition-configuration
              [transition]="selectedTransition()!"
              [workflowConfig]="workflowConfig()"
              (transitionModified)="onWorkflowModified()"
              (deleteTransition)="deleteTransition($event)"
              (closePanel)="selectedTransition.set(null)"
            ></app-transition-configuration>
          } @else if (selectedState()) {
            <app-state-configuration
              [state]="selectedState()!"
              [workflowConfig]="workflowConfig()"
              (stateModified)="onWorkflowModified()"
              (closePanel)="selectedState.set(null)"
            ></app-state-configuration>
          }
        }
      </div>

      <!-- 3. JSON View Modal Overlay -->
      @if (showJsonModal()) {
        <app-workflow-json-modal
          [workflowConfig]="workflowConfig()"
          (close)="showJsonModal.set(false)"
        ></app-workflow-json-modal>
      }

      <!-- 4. Schema View Modal Overlay -->
      @if (showSchemaModal()) {
        <app-workflow-schema-modal
          [workflowConfig]="workflowConfig()"
          (close)="showSchemaModal.set(false)"
        ></app-workflow-schema-modal>
      }

      <!-- 5. Rename State Dialog Modal -->
      @if (showRenameModal()) {
        <div class="modal-backdrop animate-fade-in" (click)="showRenameModal.set(false)">
          <div class="rename-dialog animate-scale-up" (click)="$event.stopPropagation()">
            <div class="rename-dialog-header">
              <h4>Rename State</h4>
              <button class="btn-close-modal" (click)="showRenameModal.set(false)">&times;</button>
            </div>
            <div class="rename-dialog-body">
              <div class="form-field">
                <label>State Name</label>
                <input type="text" [(ngModel)]="renameNewName" class="styled-input" placeholder="e.g. Verify PAN" />
              </div>
              <div class="form-field">
                <label>State Code</label>
                <input type="text" [(ngModel)]="renameNewCode" class="styled-input code-font" placeholder="e.g. VERIFY_PAN" />
                <span class="field-hint">Uppercase code used in transitions and system orchestration</span>
              </div>
            </div>
            <div class="rename-dialog-footer">
              <button class="btn-dialog btn-dialog-sec" (click)="showRenameModal.set(false)">Cancel</button>
              <button class="btn-dialog btn-dialog-pri" (click)="confirmRename()" [disabled]="!renameNewCode.trim()">
                Save Changes
              </button>
            </div>
          </div>
        </div>
      }

      <!-- 6. Inactivate Workflow Modal Dialog -->
      @if (showInactivateModal()) {
        <div class="modal-backdrop animate-fade-in" (click)="showInactivateModal.set(false)">
          <div class="rename-dialog animate-scale-up" (click)="$event.stopPropagation()">
            <div class="rename-dialog-header">
              <h4>Inactivate Workflow Definition</h4>
              <button class="btn-close-modal" (click)="showInactivateModal.set(false)">&times;</button>
            </div>
            <div class="rename-dialog-body">
              <div class="inactivate-desc-card">
                <p>Are you sure you want to inactivate <strong>{{ workflowConfig()?.workflowName }}</strong> ({{ definition()?.workflowCode }} v{{ definition()?.version }})?</p>
                <div class="safe-delete-badge">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="safe-icon">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                  <span><strong>Zero Data Loss:</strong> Status will change to RETIRED / INACTV. Existing instances and execution history will not be truncated or deleted.</span>
                </div>
              </div>
            </div>
            <div class="rename-dialog-footer">
              <button class="btn-dialog btn-dialog-sec" (click)="showInactivateModal.set(false)" [disabled]="inactivating()">Cancel</button>
              <button class="btn-dialog btn-dialog-danger" (click)="confirmInactivate()" [disabled]="inactivating()">
                {{ inactivating() ? 'Inactivating...' : 'Confirm Inactivate' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- 7. Validation Diagnostics Drawer -->
      @if (showValidationDrawer()) {
        <div class="validation-drawer-backdrop animate-fade-in" (click)="showValidationDrawer.set(false)">
          <div class="validation-drawer animate-slide-left" (click)="$event.stopPropagation()">
            <div class="drawer-header">
              <div class="drawer-title-row">
                <h4>Graph Integrity Diagnostics</h4>
                <span class="drawer-pill" [class.valid-pill]="validation()?.valid" [class.invalid-pill]="!validation()?.valid">
                  {{ validation()?.valid ? 'PASSED' : 'ERRORS DETECTED' }}
                </span>
              </div>
              <button class="btn-close-drawer" (click)="showValidationDrawer.set(false)">&times;</button>
            </div>
            <div class="drawer-body">
              @if (validation()?.valid) {
                <div class="validation-success-card">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="v-icon-success">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                  <div>
                    <h5>Graph Structure Valid</h5>
                    <p>All states, transitions, reachability paths, and rules verified. Safe to publish.</p>
                  </div>
                </div>
              } @else {
                <div class="validation-errors-list">
                  <h5>Validation Errors (Must Fix Before Publish)</h5>
                  @for (err of validation()?.errors || []; track err) {
                    <div class="err-row">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="v-icon-err">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="12" y1="8" x2="12" y2="12"/>
                        <line x1="12" y1="16" x2="12.01" y2="16"/>
                      </svg>
                      <span>{{ err }}</span>
                    </div>
                  }
                </div>
              }

              @if ((validation()?.warnings || []).length > 0) {
                <div class="validation-warnings-list">
                  <h5>Warnings ({{ validation()?.warnings?.length }})</h5>
                  @for (warn of validation()?.warnings || []; track warn) {
                    <div class="warn-row">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="v-icon-warn">
                        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                        <line x1="12" y1="9" x2="12" y2="13"/>
                        <line x1="12" y1="17" x2="12.01" y2="17"/>
                      </svg>
                      <span>{{ warn }}</span>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }

    .designer-container {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100vh;
      overflow: hidden;
      background: var(--canvas-bg, #f8fafc);

      &.is-fullscreen {
        position: fixed;
        inset: 0;
        z-index: 1000;
        width: 100vw;
        height: 100vh;
        background: var(--bg-canvas);
      }
    }

    /* 1. Header Bar */
    .designer-header {
      height: 52px;
      min-height: 52px;
      background: var(--bg-surface);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      color: var(--text-primary);
      border-bottom: 1px solid var(--border-default);
      box-shadow: var(--shadow-sm);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 16px;
      z-index: 30;
      user-select: none;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .btn-back {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      color: var(--text-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        color: var(--color-primary);
      }
    }

    .icon-svg {
      width: 16px;
      height: 16px;
    }

    .title-section {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .workflow-name-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: var(--text-primary);
      letter-spacing: -0.01em;
      text-wrap: balance;
    }

    .status-pill {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;

      &.status-active, &.status-published {
        background: var(--color-success-bg);
        color: var(--color-success);
        border: 1px solid var(--color-success-border);
      }

      &.status-draft {
        background: var(--color-warning-bg);
        color: var(--color-warning);
        border: 1px solid var(--color-warning-border);
      }

      &.status-validated {
        background: var(--color-info-bg);
        color: var(--color-info);
        border: 1px solid var(--color-info-border);
      }

      &.status-retired, &.status-inactive {
        background: var(--status-inactive-bg);
        color: var(--text-muted);
        border: 1px solid var(--border-default);
      }
    }

    .version-menu-wrap {
      position: relative;
    }

    .version-dropdown-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: 6px;
      font-size: 11px;
      font-weight: 600;
      color: var(--text-secondary);
      cursor: pointer;
      transition: all 130ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        color: var(--text-primary);
      }
    }

    .version-dropdown-menu {
      position: absolute;
      top: 34px;
      left: 0;
      width: 240px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 8px;
      box-shadow: var(--shadow-xl);
      z-index: 100;
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .version-menu-header {
      padding: 6px 8px 4px;
      font-size: 10.5px;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .version-item-btn {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      padding: 7px 8px;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      cursor: pointer;
      text-align: left;
      transition: all 120ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        border-color: var(--border-default);
      }

      &.selected {
        background: var(--color-info-bg);
        border-color: var(--color-info-border);
      }
    }

    .version-item-title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      font-size: 11.5px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .v-num {
      color: var(--text-primary);
    }

    .v-badge {
      font-size: 9px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 10px;
      text-transform: uppercase;
    }

    .version-item-meta {
      font-size: 10px;
      color: var(--text-muted);
    }

    .version-menu-footer {
      border-top: 1px solid var(--border-subtle);
      padding-top: 6px;
      margin-top: 2px;
    }

    .btn-create-version-menu {
      width: 100%;
      padding: 6px 8px;
      border-radius: 5px;
      border: 1px dashed var(--color-primary);
      background: var(--color-info-bg);
      color: var(--color-primary);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: all 120ms ease;

      &:hover {
        background: var(--color-primary-light);
      }
    }

    .chevron-sm {
      width: 12px;
      height: 12px;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-hdr {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 32px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      color: var(--text-primary);
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: var(--shadow-xs);
      transition: all 160ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover:not(:disabled) {
        background: var(--bg-surface-hover);
        color: var(--color-primary);
        border-color: var(--color-primary-border);
        transform: translateY(-1px);
      }

      &:active:not(:disabled) {
        transform: translateY(0);
      }

      &:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      &.btn-hdr-primary {
        background: var(--color-primary-gradient);
        background-color: var(--color-primary);
        border-color: var(--color-primary-border);
        color: #ffffff;
        box-shadow: 0 2px 8px var(--color-primary-glow);

        &:hover:not(:disabled) {
          background: linear-gradient(135deg var(--in-oklch), #4338ca 0%, #6d28d9 60%, #0891b2 100%);
          background-color: var(--color-primary-hover);
          box-shadow: 0 4px 14px var(--color-primary-glow);
          color: #ffffff;
          transform: translateY(-1px);
        }

        &:active:not(:disabled) {
          transform: translateY(0);
        }
      }

      &.btn-hdr-danger {
        background: var(--color-danger-bg);
        border-color: var(--color-danger-border);
        color: var(--color-danger);

        &:hover:not(:disabled) {
          background: rgba(239, 68, 68, 0.18);
          color: var(--color-danger);
        }
      }
    }

    .btn-hdr-icon {
      width: 14px;
      height: 14px;
    }

    .badge-err-count {
      padding: 1px 5px;
      border-radius: 10px;
      background: #ef4444;
      color: #ffffff;
      font-size: 9.5px;
      font-weight: 700;
    }

    /* Template Dropdown Menu */
    .template-menu-wrap {
      position: relative;
    }

    .template-dropdown-menu {
      position: absolute;
      top: 38px;
      right: 0;
      width: 320px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.2);
      padding: 6px;
      z-index: 100;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .template-menu-header {
      padding: 8px 10px 4px;
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .template-item-btn {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      padding: 8px 10px;
      border: 1px solid transparent;
      background: transparent;
      border-radius: 6px;
      cursor: pointer;
      text-align: left;
      transition: all 120ms ease;

      &:hover {
        background: #f1f5f9;
        border-color: #e2e8f0;
      }
    }

    .template-item-title {
      font-size: 12px;
      font-weight: 700;
      color: #0f172a;
    }

    .template-item-desc {
      font-size: 11px;
      color: #64748b;
      line-height: 1.3;
    }

    /* Full-Screen Top Bar */
    .fullscreen-top-bar {
      height: 44px;
      background: rgba(15, 23, 42, 0.95);
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      padding: 0 18px;
      z-index: 30;
      user-select: none;
    }

    .fs-title-group {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .fs-btn-exit {
      padding: 4px 10px;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 600;
      color: #ffffff;
      cursor: pointer;

      &:hover {
        background: rgba(255, 255, 255, 0.18);
      }
    }

    .fs-workflow-title {
      margin: 0;
      font-size: 14px;
      font-weight: 700;
      color: #f8fafc;
    }

    /* 2. Workspace: 3-column Canvas-first layout */
    .designer-workspace {
      flex: 1;
      display: flex;
      width: 100%;
      height: calc(100vh - 52px);
      overflow: hidden;
      position: relative;

      &.workspace-fullscreen {
        height: calc(100vh - 44px);
      }
    }

    app-state-palette {
      display: block;
      width: 250px;
      min-width: 250px;
      height: 100%;
      flex-shrink: 0;
      z-index: 20;
      transition: width 200ms cubic-bezier(0.16, 1, 0.3, 1), min-width 200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 160ms ease, transform 200ms cubic-bezier(0.16, 1, 0.3, 1);
      overflow: hidden;

      &.collapsed {
        width: 0 !important;
        min-width: 0 !important;
        opacity: 0;
        transform: translateX(-100%);
        pointer-events: none;
      }
    }

    .btn-expand-palette-dock {
      position: absolute;
      top: 14px;
      left: 14px;
      z-index: 35;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 6px 12px 6px 10px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.04);
      font-size: 11.5px;
      font-weight: 600;
      color: #334155;
      cursor: pointer;
      user-select: none;
      transition: all 140ms ease;

      &:hover {
        background: #f8fafc;
        border-color: #94a3b8;
        color: #0f172a;
        transform: translateX(2px);
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12);
      }
    }

    .expand-dock-icon {
      width: 14px;
      height: 14px;
      color: var(--color-primary);
    }

    .chevron-dock-icon {
      width: 13px;
      height: 13px;
      color: #64748b;
    }

    .is-fullscreen .btn-expand-palette-dock {
      background: rgba(30, 41, 59, 0.95);
      border-color: rgba(255, 255, 255, 0.18);
      color: #f1f5f9;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);

      &:hover {
        background: #334155;
        color: #ffffff;
      }

      .expand-dock-icon {
        color: var(--color-primary-light, #818cf8);
      }
      .chevron-dock-icon {
        color: #94a3b8;
      }
    }

    .canvas-viewport-wrapper {
      position: relative;
      flex: 1 1 0%;
      width: 0;
      min-width: 0;
      height: 100%;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    app-workflow-canvas {
      display: block;
      flex: 1 1 0%;
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      position: relative;
      overflow: hidden;
    }

    app-state-configuration,
    app-transition-configuration {
      display: block;
      width: 340px;
      min-width: 340px;
      height: 100%;
      flex-shrink: 0;
      z-index: 20;
    }

    .fullscreen-floating-drawer {
      position: absolute;
      right: 0;
      top: 0;
      bottom: 0;
      width: 340px;
      z-index: 45;
      box-shadow: -8px 0 28px rgba(0, 0, 0, 0.35);
      background: var(--bg-surface);
      border-left: 1px solid var(--border-default);
    }

    /* Modals & Dialogs */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1050;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .rename-dialog {
      width: 100%;
      max-width: 420px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 12px;
      box-shadow: var(--shadow-xl);
      overflow: hidden;
    }

    .rename-dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      border-bottom: 1px solid var(--border-subtle);
      background: var(--bg-subtle);

      h4 {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
        color: var(--text-primary);
      }
    }

    .btn-close-modal {
      width: 24px;
      height: 24px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-size: 18px;
      cursor: pointer;

      &:hover { color: var(--text-primary); }
    }

    .rename-dialog-body {
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: var(--bg-surface);
    }

    .form-field {
      display: flex;
      flex-direction: column;
      gap: 4px;

      label {
        font-size: 11px;
        font-weight: 600;
        color: var(--text-secondary);
      }
    }

    .styled-input {
      height: 32px;
      padding: 0 8px;
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      border-radius: 6px;
      font-size: 12px;
      color: var(--text-primary);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);

      &:focus {
        outline: none;
        border-color: var(--border-focus);
        box-shadow: var(--focus-ring);
      }
    }

    .code-font {
      font-family: var(--font-family-mono);
    }

    .field-hint {
      font-size: 10.5px;
      color: var(--text-muted);
    }

    .rename-dialog-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 18px;
      border-top: 1px solid var(--border-subtle);
      background: var(--bg-subtle);
    }

    .btn-dialog {
      padding: 6px 14px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;

      &.btn-dialog-sec {
        background: var(--bg-surface);
        border: 1px solid var(--border-default);
        color: var(--text-primary);
        box-shadow: var(--shadow-xs);

        &:hover {
          background: var(--bg-surface-hover);
        }
      }

      &.btn-dialog-pri {
        background: var(--color-primary);
        border: none;
        color: #ffffff;

        &:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
      }

      &.btn-dialog-danger {
        background: var(--color-danger);
        border: none;
        color: #ffffff;

        &:hover:not(:disabled) {
          background: var(--color-danger-hover);
        }

        &:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
      }
    }

    .inactivate-desc-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 13px;
      color: var(--text-secondary);

      p { margin: 0; line-height: 1.5; }
    }

    .safe-delete-badge {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      background: var(--color-success-bg);
      border: 1px solid var(--color-success-border);
      padding: 10px 12px;
      border-radius: 6px;
      font-size: 11.5px;
      color: var(--color-success);
      line-height: 1.4;
    }

    .safe-icon {
      width: 16px;
      height: 16px;
      color: var(--color-success);
      flex-shrink: 0;
      margin-top: 1px;
    }

    /* Validation Drawer */
    .validation-drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1040;
      background: var(--bg-overlay);
      display: flex;
      justify-content: flex-end;
    }

    .validation-drawer {
      width: 380px;
      height: 100%;
      background: var(--bg-surface);
      border-left: 1px solid var(--border-default);
      box-shadow: var(--shadow-xl);
      display: flex;
      flex-direction: column;
    }

    .drawer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-subtle);
      background: var(--bg-subtle);
    }

    .drawer-title-row {
      display: flex;
      align-items: center;
      gap: 10px;

      h4 {
        margin: 0;
        font-size: 13.5px;
        font-weight: 700;
        color: var(--text-primary);
      }
    }

    .drawer-pill {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 12px;

      &.valid-pill { background: var(--color-success-bg); color: var(--color-success); border: 1px solid var(--color-success-border); }
      &.invalid-pill { background: var(--color-danger-bg); color: var(--color-danger); border: 1px solid var(--color-danger-border); }
    }

    .btn-close-drawer {
      width: 24px;
      height: 24px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-size: 18px;
      cursor: pointer;

      &:hover { color: var(--text-primary); }
    }

    .drawer-body {
      flex: 1;
      padding: 16px 20px;
      overflow-y: auto;
      background: var(--bg-surface);
    }

    .validation-success-card {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 14px;
      background: var(--color-success-bg);
      border: 1px solid var(--color-success-border);
      border-radius: 8px;

      h5 {
        margin: 0 0 4px;
        font-size: 13px;
        font-weight: 700;
        color: var(--color-success);
      }

      p {
        margin: 0;
        font-size: 11.5px;
        color: var(--text-secondary);
        line-height: 1.4;
      }
    }

    .v-icon-success {
      width: 20px;
      height: 20px;
      color: var(--color-success);
      flex-shrink: 0;
    }

    .validation-errors-list {
      display: flex;
      flex-direction: column;
      gap: 8px;

      h5 {
        margin: 0 0 6px;
        font-size: 12.5px;
        font-weight: 700;
        color: var(--color-danger);
      }
    }

    .err-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 8px 10px;
      background: var(--color-danger-bg);
      border: 1px solid var(--color-danger-border);
      border-radius: 6px;
      font-size: 11.5px;
      color: var(--color-danger);
    }

    .v-icon-err {
      width: 14px;
      height: 14px;
      color: var(--color-danger);
      flex-shrink: 0;
      margin-top: 1px;
    }

    .validation-warnings-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 16px;

      h5 {
        margin: 0 0 6px;
        font-size: 12.5px;
        font-weight: 700;
        color: var(--color-warning);
      }
    }

    .warn-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 8px 10px;
      background: var(--color-warning-bg);
      border: 1px solid var(--color-warning-border);
      border-radius: 6px;
      font-size: 11.5px;
      color: var(--color-warning);
    }

    .v-icon-warn {
      width: 14px;
      height: 14px;
      color: var(--color-warning);
      flex-shrink: 0;
      margin-top: 1px;
    }

    /* Published Immutability Banner */
    .published-immutable-banner {
      position: absolute;
      top: 14px;
      left: 180px;
      right: 20px;
      z-index: 30;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 14px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-left: 4px solid var(--color-success);
      border-radius: 6px;
      box-shadow: var(--shadow-md);
    }

    .banner-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .banner-lock-icon {
      width: 16px;
      height: 16px;
      color: var(--color-success);
      flex-shrink: 0;
    }

    .banner-text {
      font-size: 11.5px;
      color: var(--text-secondary);
      line-height: 1.4;

      strong {
        color: var(--text-primary);
      }
    }

    .btn-banner-new-version {
      padding: 4px 10px;
      border-radius: 5px;
      background: #10b981;
      border: 1px solid #059669;
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: all 130ms ease;

      &:hover {
        background: #059669;
      }
    }

    .btn-new-version {
      background: #10b981 !important;
      border-color: #059669 !important;

      &:hover:not(:disabled) {
        background: #059669 !important;
      }
    }

    .spinner-sm {
      display: inline-block;
      width: 12px;
      height: 12px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #ffffff;
      border-radius: 50%;
      animation: spin 700ms linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes slideLeft {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }
    .animate-slide-left { animation: slideLeft 180ms cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-fade-in { animation: fadeIn 180ms ease forwards; }
    .animate-scale-up { animation: scaleUp 180ms cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes scaleUp { from { transform: scale(0.96); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  `]
})
export class WorkflowDesignerComponent implements OnInit {
  private readonly workflowService = inject(WorkflowService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // Workflow Signals
  readonly definition = signal<WorkflowDefinitionDetail | null>(null);
  readonly workflowConfig = signal<WorkflowConfig | null>(null);
  readonly selectedState = signal<StateConfig | null>(null);
  readonly selectedTransition = signal<TransitionConfig | null>(null);
  readonly validation = signal<WorkflowValidationResult | null>(null);

  // View & Tool States
  readonly versions = signal<WorkflowDefinitionSummary[]>([]);
  readonly showVersionMenu = signal<boolean>(false);
  readonly isFullscreen = signal<boolean>(false);
  readonly isPaletteCollapsed = signal<boolean>(false);
  readonly canvasZoom = signal<number>(1);
  readonly showGrid = signal<boolean>(true);
  readonly showJsonModal = signal<boolean>(false);
  readonly showSchemaModal = signal<boolean>(false);
  readonly showValidationDrawer = signal<boolean>(false);
  readonly showTemplateMenu = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly publishing = signal<boolean>(false);

  readonly isPublished = computed<boolean>(() => {
    const s = this.definition()?.statusCode?.toUpperCase();
    return s === 'PUBLISHED' || s === 'ACTIVE';
  });

  readonly isRetired = computed<boolean>(() => {
    return this.definition()?.statusCode?.toUpperCase() === 'RETIRED';
  });

  // Rename Dialog State
  readonly showRenameModal = signal<boolean>(false);
  renameTargetState: StateConfig | null = null;
  renameNewName = '';
  renameNewCode = '';

  // Inactivate Dialog State
  readonly showInactivateModal = signal<boolean>(false);
  readonly inactivating = signal<boolean>(false);

  selectedVersion = '1.0';

  // Undo / Redo History Stack
  private historyStack: string[] = [];
  readonly historyIndex = signal<number>(-1);
  readonly historyLength = signal<number>(0);
  private readonly maxHistory = 30;

  readonly canUndo = computed<boolean>(() => this.historyIndex() > 0);
  readonly canRedo = computed<boolean>(() => this.historyIndex() < this.historyLength() - 1);

  ngOnInit(): void {
    const refId = this.route.snapshot.paramMap.get('referenceId');
    if (refId && refId !== 'new') {
      this.loadDefinition(refId);
    } else {
      this.initDefaultPartnerOnboarding();
    }
  }

  togglePaletteCollapse(): void {
    this.isPaletteCollapsed.update(c => !c);
  }

  // Keyboard Shortcuts: Ctrl+B (Toggle Palette), Ctrl+Z (Undo), Ctrl+Y (Redo), Escape (Exit Fullscreen / Close modals)
  @HostListener('window:keydown', ['$event'])
  handleKeyboardShortcuts(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey) {
      if (event.key === 'b' || event.key === 'B') {
        event.preventDefault();
        this.togglePaletteCollapse();
      } else if (event.key === 'z' || event.key === 'Z') {
        if (event.shiftKey) {
          event.preventDefault();
          this.redo();
        } else {
          event.preventDefault();
          this.undo();
        }
      } else if (event.key === 'y' || event.key === 'Y') {
        event.preventDefault();
        this.redo();
      }
    } else if (event.key === 'Escape') {
      if (this.showJsonModal()) this.showJsonModal.set(false);
      else if (this.showSchemaModal()) this.showSchemaModal.set(false);
      else if (this.showRenameModal()) this.showRenameModal.set(false);
      else if (this.showValidationDrawer()) this.showValidationDrawer.set(false);
      else if (this.isFullscreen()) this.isFullscreen.set(false);
    }
  }

  // ==========================================
  // UNDO / REDO STATE MANAGEMENT
  // ==========================================
  private pushHistorySnapshot(): void {
    const config = this.workflowConfig();
    if (!config) return;
    const serialized = JSON.stringify(config);

    // If currently not at latest history index, truncate redo branch
    if (this.historyIndex() < this.historyStack.length - 1) {
      this.historyStack = this.historyStack.slice(0, this.historyIndex() + 1);
    }

    this.historyStack.push(serialized);
    if (this.historyStack.length > this.maxHistory) {
      this.historyStack.shift();
    }
    this.historyIndex.set(this.historyStack.length - 1);
    this.historyLength.set(this.historyStack.length);
  }

  undo(): void {
    if (this.historyIndex() > 0) {
      this.historyIndex.update(idx => idx - 1);
      const restored: WorkflowConfig = JSON.parse(this.historyStack[this.historyIndex()]);
      this.workflowConfig.set(restored);
      this.rebindSelectionAfterRestore(restored);
      this.runValidation();
    }
  }

  redo(): void {
    if (this.historyIndex() < this.historyStack.length - 1) {
      this.historyIndex.update(idx => idx + 1);
      const restored: WorkflowConfig = JSON.parse(this.historyStack[this.historyIndex()]);
      this.workflowConfig.set(restored);
      this.rebindSelectionAfterRestore(restored);
      this.runValidation();
    }
  }

  private rebindSelectionAfterRestore(config: WorkflowConfig): void {
    const curState = this.selectedState();
    if (curState) {
      const match = config.states.find(s => s.stateCode === curState.stateCode);
      this.selectedState.set(match || config.states[0] || null);
    }
    const curTrans = this.selectedTransition();
    if (curTrans) {
      for (const s of config.states) {
        const match = s.transitions?.find(t => t.transitionCode === curTrans.transitionCode);
        if (match) {
          this.selectedTransition.set(match);
          return;
        }
      }
      this.selectedTransition.set(null);
    }
  }

  // ==========================================
  // WORKFLOW MUTATION HANDLERS
  // ==========================================
  onWorkflowModified(): void {
    const config = this.workflowConfig();
    if (config) {
      this.workflowConfig.set({ ...config, states: [...config.states] });
    }
    this.pushHistorySnapshot();
    this.runValidation();
  }

  onStateMoved(st: StateConfig): void {
    this.pushHistorySnapshot();
  }

  selectState(st: StateConfig): void {
    this.selectedState.set(st);
    this.selectedTransition.set(null);
  }

  selectTransition(t?: TransitionConfig): void {
    this.selectedTransition.set(t || null);
    if (t) {
      this.selectedState.set(null);
    }
  }

  addState(type: StateType): void {
    const config = this.workflowConfig();
    if (!config) return;

    const count = (config.states || []).length + 1;
    const baseCode = `${type}_STATE_${count}`;
    const newState: StateConfig = {
      stateCode: baseCode,
      stateName: `New ${type.replace('_', ' ')}`,
      stateType: type,
      layout: { x: 300 + (count % 4) * 40, y: 200 + (count % 3) * 40 },
      fields: type === 'INPUT' ? [{ fieldCode: `f_${count}`, fieldName: 'Input Field', fieldType: 'TEXT', required: false }] : [],
      actions: type !== 'TERMINAL_SUCCESS' && type !== 'TERMINAL_REJECT' ? [{ actionCode: 'PROCEED', actionName: 'Proceed', actionType: 'PRIMARY' }] : [],
      transitions: []
    };

    config.states.push(newState);
    this.selectState(newState);
    this.onWorkflowModified();
  }

  duplicateState(st: StateConfig): void {
    const config = this.workflowConfig();
    if (!config) return;

    const baseCode = `${st.stateCode}_COPY`;
    let newCode = baseCode;
    let counter = 1;
    while (config.states.some(s => s.stateCode === newCode)) {
      counter++;
      newCode = `${baseCode}_${counter}`;
    }

    const cloned: StateConfig = JSON.parse(JSON.stringify(st));
    cloned.stateCode = newCode;
    cloned.stateName = `${st.stateName} (Copy)`;
    cloned.layout = {
      x: (st.layout?.x || 150) + 40,
      y: (st.layout?.y || 150) + 40
    };

    config.states.push(cloned);
    this.selectState(cloned);
    this.onWorkflowModified();
  }

  openRenameModal(st: StateConfig): void {
    this.renameTargetState = st;
    this.renameNewName = st.stateName;
    this.renameNewCode = st.stateCode;
    this.showRenameModal.set(true);
  }

  confirmRename(): void {
    if (!this.renameTargetState || !this.renameNewCode.trim()) return;

    const oldCode = this.renameTargetState.stateCode;
    const newCode = this.renameNewCode.trim().toUpperCase().replace(/\s+/g, '_');
    const newName = this.renameNewName.trim() || newCode;

    this.renameTargetState.stateCode = newCode;
    this.renameTargetState.stateName = newName;

    // Cascade rename to transitions
    const config = this.workflowConfig();
    if (config) {
      if (config.initialState === oldCode) config.initialState = newCode;
      for (const s of config.states) {
        if (s.transitions) {
          for (const t of s.transitions) {
            if (t.fromState === oldCode) t.fromState = newCode;
            if (t.toState === oldCode) t.toState = newCode;
          }
        }
      }
    }

    this.showRenameModal.set(false);
    this.onWorkflowModified();
  }

  deleteState(st: StateConfig): void {
    const config = this.workflowConfig();
    if (!config) return;

    config.states = config.states.filter(s => s.stateCode !== st.stateCode);

    // Remove transitions pointing to or from deleted state
    for (const s of config.states) {
      if (s.transitions) {
        s.transitions = s.transitions.filter(t => t.toState !== st.stateCode);
      }
    }

    if (config.initialState === st.stateCode) {
      config.initialState = config.states[0]?.stateCode || '';
    }

    if (this.selectedState()?.stateCode === st.stateCode) {
      this.selectedState.set(config.states[0] || null);
    }
    this.onWorkflowModified();
  }

  deleteTransition(t: TransitionConfig): void {
    const config = this.workflowConfig();
    if (!config) return;

    for (const s of config.states) {
      if (s.transitions) {
        s.transitions = s.transitions.filter(item => item.transitionCode !== t.transitionCode);
      }
    }
    this.selectedTransition.set(null);
    this.onWorkflowModified();
  }

  // ==========================================
  // TOOLBAR CONTROLS
  // ==========================================
  zoomIn(): void {
    this.canvasZoom.update(z => Math.min(2.0, +(z + 0.1).toFixed(1)));
  }

  zoomOut(): void {
    this.canvasZoom.update(z => Math.max(0.5, +(z - 0.1).toFixed(1)));
  }

  resetZoom(): void {
    this.canvasZoom.set(1);
  }

  fitToScreen(): void {
    this.canvasZoom.set(0.9);
  }

  toggleGrid(): void {
    this.showGrid.update(g => !g);
  }

  toggleFullScreen(): void {
    this.isFullscreen.update(fs => !fs);
  }

  toggleTemplateMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.showTemplateMenu.update(v => !v);
  }

  // ==========================================
  // AUTO ALIGN & TEMPLATES
  // ==========================================
  autoAlignStates(): void {
    const config = this.workflowConfig();
    if (!config || !config.states) return;

    const coords: Record<string, { x: number; y: number }> = {
      START: { x: 50, y: 140 },
      BASIC_DETAILS: { x: 135, y: 105 },
      BUSINESS_DETAILS: { x: 335, y: 105 },
      CREATE_PARTNER: { x: 535, y: 105 },
      KYC_DETAILS: { x: 735, y: 105 },
      KYC_REQUIRED: { x: 770, y: 245 },
      FORK_KYC: { x: 375, y: 310 },
      VERIFY_PAN: { x: 190, y: 400 },
      VERIFY_GST: { x: 375, y: 400 },
      VERIFY_AADHAAR: { x: 560, y: 400 },
      JOIN_KYC: { x: 290, y: 550 },
      BANK_DETAILS: { x: 440, y: 535 },
      DOCUMENT_UPLOAD: { x: 640, y: 535 },
      FINAL_APPROVAL: { x: 840, y: 535 },
      END: { x: 1040, y: 570 }
    };

    let fallbackX = 150;
    let fallbackY = 150;
    for (const s of config.states) {
      if (coords[s.stateCode]) {
        s.layout = { ...coords[s.stateCode] };
      } else {
        s.layout = { x: fallbackX, y: fallbackY };
        fallbackX += 190;
        if (fallbackX > 900) {
          fallbackX = 150;
          fallbackY += 160;
        }
      }
    }
    this.onWorkflowModified();
  }

  loadPartnerOnboardingTemplate(): void {
    this.showTemplateMenu.set(false);
    const fullWorkflow: WorkflowConfig = {
      workflowCode: 'PARTNER_ONBOARDING',
      workflowName: 'Partner Onboarding',
      description: 'End-to-end multi-step partner verification, automated KYC, and document approval.',
      initialState: 'START',
      states: [
        {
          stateCode: 'START',
          stateName: 'Start',
          stateType: 'INITIAL',
          layout: { x: 50, y: 140 },
          transitions: [{ transitionCode: 'T_START_1', fromState: 'START', toState: 'BASIC_DETAILS', actionCode: '*' }]
        },
        {
          stateCode: 'BASIC_DETAILS',
          stateName: 'Basic Details',
          stateType: 'INPUT',
          layout: { x: 135, y: 105 },
          fields: [
            { fieldCode: 'partnerName', fieldName: 'Partner Legal Name', fieldType: 'TEXT', required: true },
            { fieldCode: 'contactEmail', fieldName: 'Primary Contact Email', fieldType: 'EMAIL', required: true },
            { fieldCode: 'phoneNumber', fieldName: 'Phone Number', fieldType: 'PHONE', required: true },
            { fieldCode: 'country', fieldName: 'Country of Incorporation', fieldType: 'SELECT', required: true }
          ],
          actions: [{ actionCode: 'NEXT', actionName: 'Next', actionType: 'PRIMARY' }],
          transitions: [{ transitionCode: 'T_BASIC_1', fromState: 'BASIC_DETAILS', toState: 'BUSINESS_DETAILS', actionCode: 'NEXT' }]
        },
        {
          stateCode: 'BUSINESS_DETAILS',
          stateName: 'Business Details',
          stateType: 'INPUT',
          layout: { x: 335, y: 105 },
          fields: [
            { fieldCode: 'businessType', fieldName: 'Entity Type', fieldType: 'SELECT', required: true },
            { fieldCode: 'regNumber', fieldName: 'Company Registration No.', fieldType: 'TEXT', required: true },
            { fieldCode: 'taxId', fieldName: 'Federal Tax ID', fieldType: 'TEXT', required: true },
            { fieldCode: 'websiteUrl', fieldName: 'Official Website', fieldType: 'TEXT', required: false },
            { fieldCode: 'yearFounded', fieldName: 'Year Founded', fieldType: 'NUMBER', required: true }
          ],
          actions: [{ actionCode: 'NEXT', actionName: 'Next', actionType: 'PRIMARY' }],
          transitions: [{ transitionCode: 'T_BUS_1', fromState: 'BUSINESS_DETAILS', toState: 'CREATE_PARTNER', actionCode: 'NEXT' }]
        },
        {
          stateCode: 'CREATE_PARTNER',
          stateName: 'Create Partner',
          stateType: 'SYSTEM_TASK',
          layout: { x: 535, y: 105 },
          execution: {
            serviceCode: 'PARTNER_SERVICE',
            endpoint: '/api/v1/partners/create',
            handlerType: 'REST',
            httpMethod: 'POST',
            timeoutMs: 5000
          },
          transitions: [{ transitionCode: 'T_CP_1', fromState: 'CREATE_PARTNER', toState: 'KYC_DETAILS', actionCode: '*' }]
        },
        {
          stateCode: 'KYC_DETAILS',
          stateName: 'KYC Details',
          stateType: 'INPUT',
          layout: { x: 735, y: 105 },
          fields: [
            { fieldCode: 'panNumber', fieldName: 'PAN / Tax Identifier', fieldType: 'TEXT', required: true },
            { fieldCode: 'gstNumber', fieldName: 'GST Identification No.', fieldType: 'TEXT', required: true },
            { fieldCode: 'aadhaarNumber', fieldName: 'Signatory ID (Aadhaar)', fieldType: 'TEXT', required: true }
          ],
          actions: [{ actionCode: 'NEXT', actionName: 'Next', actionType: 'PRIMARY' }],
          transitions: [{ transitionCode: 'T_KYC_1', fromState: 'KYC_DETAILS', toState: 'KYC_REQUIRED', actionCode: 'NEXT' }]
        },
        {
          stateCode: 'KYC_REQUIRED',
          stateName: 'KYC Required?',
          stateType: 'DECISION',
          layout: { x: 770, y: 245 },
          transitions: [
            {
              transitionCode: 'T_DEC_YES',
              fromState: 'KYC_REQUIRED',
              toState: 'FORK_KYC',
              actionCode: 'Yes',
              condition: { conditionType: 'ALWAYS_TRUE' }
            },
            {
              transitionCode: 'T_DEC_NO',
              fromState: 'KYC_REQUIRED',
              toState: 'DOCUMENT_UPLOAD',
              actionCode: 'No',
              condition: { conditionType: 'EXPRESSION', expression: "#data['exemptKyc'] == true" }
            }
          ]
        },
        {
          stateCode: 'FORK_KYC',
          stateName: 'Fork (KYC)',
          stateType: 'FORK',
          layout: { x: 375, y: 310 },
          transitions: [
            { transitionCode: 'T_FORK_1', fromState: 'FORK_KYC', toState: 'VERIFY_PAN', actionCode: '*' },
            { transitionCode: 'T_FORK_2', fromState: 'FORK_KYC', toState: 'VERIFY_GST', actionCode: '*' },
            { transitionCode: 'T_FORK_3', fromState: 'FORK_KYC', toState: 'VERIFY_AADHAAR', actionCode: '*' }
          ]
        },
        {
          stateCode: 'VERIFY_PAN',
          stateName: 'Verify PAN',
          stateType: 'SYSTEM_TASK',
          layout: { x: 190, y: 400 },
          execution: {
            serviceCode: 'KYC_SERVICE',
            endpoint: '/api/v1/kyc/pan/verify',
            handlerType: 'REST',
            httpMethod: 'POST',
            timeoutMs: 30000
          },
          transitions: [{ transitionCode: 'T_VPAN_1', fromState: 'VERIFY_PAN', toState: 'JOIN_KYC', actionCode: '*' }]
        },
        {
          stateCode: 'VERIFY_GST',
          stateName: 'Verify GST',
          stateType: 'SYSTEM_TASK',
          layout: { x: 375, y: 400 },
          execution: {
            serviceCode: 'KYC_SERVICE',
            endpoint: '/api/v1/kyc/gst/verify',
            handlerType: 'REST',
            httpMethod: 'POST',
            timeoutMs: 30000
          },
          transitions: [{ transitionCode: 'T_VGST_1', fromState: 'VERIFY_GST', toState: 'JOIN_KYC', actionCode: '*' }]
        },
        {
          stateCode: 'VERIFY_AADHAAR',
          stateName: 'Verify Aadhaar',
          stateType: 'SYSTEM_TASK',
          layout: { x: 560, y: 400 },
          execution: {
            serviceCode: 'KYC_SERVICE',
            endpoint: '/api/v1/kyc/aadhaar/verify',
            handlerType: 'REST',
            httpMethod: 'POST',
            timeoutMs: 30000
          },
          transitions: [{ transitionCode: 'T_VAAD_1', fromState: 'VERIFY_AADHAAR', toState: 'JOIN_KYC', actionCode: '*' }]
        },
        {
          stateCode: 'JOIN_KYC',
          stateName: 'Join (KYC)',
          stateType: 'JOIN',
          layout: { x: 290, y: 550 },
          transitions: [{ transitionCode: 'T_JOIN_1', fromState: 'JOIN_KYC', toState: 'BANK_DETAILS', actionCode: '*' }]
        },
        {
          stateCode: 'BANK_DETAILS',
          stateName: 'Bank Details',
          stateType: 'INPUT',
          layout: { x: 440, y: 535 },
          fields: [
            { fieldCode: 'accountHolder', fieldName: 'Beneficiary Name', fieldType: 'TEXT', required: true },
            { fieldCode: 'bankName', fieldName: 'Bank Name', fieldType: 'TEXT', required: true },
            { fieldCode: 'accountNumber', fieldName: 'Account Number', fieldType: 'TEXT', required: true },
            { fieldCode: 'routingCode', fieldName: 'IFSC / Routing Code', fieldType: 'TEXT', required: true }
          ],
          actions: [{ actionCode: 'NEXT', actionName: 'Next', actionType: 'PRIMARY' }],
          transitions: [{ transitionCode: 'T_BANK_1', fromState: 'BANK_DETAILS', toState: 'DOCUMENT_UPLOAD', actionCode: 'NEXT' }]
        },
        {
          stateCode: 'DOCUMENT_UPLOAD',
          stateName: 'Upload Documents',
          stateType: 'INPUT',
          layout: { x: 640, y: 535 },
          fields: [
            { fieldCode: 'regCertificate', fieldName: 'Company Registration Certificate', fieldType: 'FILE_UPLOAD', required: true },
            { fieldCode: 'taxCertificate', fieldName: 'Tax Exemption / GST Certificate', fieldType: 'FILE_UPLOAD', required: true }
          ],
          actions: [{ actionCode: 'SUBMIT', actionName: 'Submit for Approval', actionType: 'PRIMARY' }],
          transitions: [{ transitionCode: 'T_DOC_1', fromState: 'DOCUMENT_UPLOAD', toState: 'FINAL_APPROVAL', actionCode: 'SUBMIT' }]
        },
        {
          stateCode: 'FINAL_APPROVAL',
          stateName: 'Final Approval',
          stateType: 'SYSTEM_TASK',
          layout: { x: 840, y: 535 },
          execution: {
            serviceCode: 'PARTNER_SERVICE',
            endpoint: '/api/v1/partners/approve',
            handlerType: 'REST',
            httpMethod: 'POST',
            timeoutMs: 5000
          },
          transitions: [{ transitionCode: 'T_APP_1', fromState: 'FINAL_APPROVAL', toState: 'END', actionCode: '*' }]
        },
        {
          stateCode: 'END',
          stateName: 'End',
          stateType: 'TERMINAL_SUCCESS',
          layout: { x: 1040, y: 570 },
          transitions: []
        }
      ]
    };

    this.workflowConfig.set(fullWorkflow);
    const pan = fullWorkflow.states.find(s => s.stateCode === 'VERIFY_PAN');
    if (pan) this.selectedState.set(pan);
    this.historyStack = [JSON.stringify(fullWorkflow)];
    this.historyIndex.set(0);
    this.historyLength.set(1);
    this.runValidation();
  }

  loadSimpleApprovalTemplate(): void {
    this.showTemplateMenu.set(false);
    const config: WorkflowConfig = {
      workflowCode: 'SIMPLE_APPROVAL',
      workflowName: 'Simple Approval Flow',
      description: 'Streamlined input submission, review, and auto-completion.',
      initialState: 'START',
      states: [
        {
          stateCode: 'START',
          stateName: 'Start',
          stateType: 'INITIAL',
          layout: { x: 60, y: 150 },
          transitions: [{ transitionCode: 'T_S1', fromState: 'START', toState: 'SUBMIT_DETAILS', actionCode: '*' }]
        },
        {
          stateCode: 'SUBMIT_DETAILS',
          stateName: 'Submit Details',
          stateType: 'INPUT',
          layout: { x: 220, y: 120 },
          fields: [
            { fieldCode: 'fullName', fieldName: 'Full Name', fieldType: 'TEXT', required: true },
            { fieldCode: 'notes', fieldName: 'Notes / Reason', fieldType: 'TEXTAREA', required: true }
          ],
          actions: [{ actionCode: 'SUBMIT', actionName: 'Submit', actionType: 'PRIMARY' }],
          transitions: [{ transitionCode: 'T_S2', fromState: 'SUBMIT_DETAILS', toState: 'MANAGER_APPROVAL', actionCode: 'SUBMIT' }]
        },
        {
          stateCode: 'MANAGER_APPROVAL',
          stateName: 'Manager Review',
          stateType: 'HUMAN_REVIEW',
          layout: { x: 460, y: 120 },
          actions: [
            { actionCode: 'APPROVE', actionName: 'Approve', actionType: 'PRIMARY' },
            { actionCode: 'REJECT', actionName: 'Reject', actionType: 'DANGER' }
          ],
          transitions: [
            { transitionCode: 'T_S3', fromState: 'MANAGER_APPROVAL', toState: 'END', actionCode: 'APPROVE' }
          ]
        },
        {
          stateCode: 'END',
          stateName: 'End',
          stateType: 'TERMINAL_SUCCESS',
          layout: { x: 700, y: 150 },
          transitions: []
        }
      ]
    };

    this.workflowConfig.set(config);
    this.selectedState.set(config.states[1]);
    this.historyStack = [JSON.stringify(config)];
    this.historyIndex.set(0);
    this.historyLength.set(1);
    this.runValidation();
  }

  loadPaymentWorkflowTemplate(): void {
    this.showTemplateMenu.set(false);
    const config: WorkflowConfig = {
      workflowCode: 'PAYMENT_VERIFICATION',
      workflowName: 'Merchant & Payment Verification',
      description: 'Bank account validation and micro-deposit checking flow.',
      initialState: 'START',
      states: [
        {
          stateCode: 'START',
          stateName: 'Start',
          stateType: 'INITIAL',
          layout: { x: 60, y: 150 },
          transitions: [{ transitionCode: 'T_P1', fromState: 'START', toState: 'BANK_FORM', actionCode: '*' }]
        },
        {
          stateCode: 'BANK_FORM',
          stateName: 'Bank Details',
          stateType: 'INPUT',
          layout: { x: 220, y: 120 },
          fields: [
            { fieldCode: 'accNum', fieldName: 'Account Number', fieldType: 'TEXT', required: true },
            { fieldCode: 'bankCode', fieldName: 'Routing Code', fieldType: 'TEXT', required: true }
          ],
          actions: [{ actionCode: 'VERIFY', actionName: 'Verify Account', actionType: 'PRIMARY' }],
          transitions: [{ transitionCode: 'T_P2', fromState: 'BANK_FORM', toState: 'DEPOSIT_CHECK', actionCode: 'VERIFY' }]
        },
        {
          stateCode: 'DEPOSIT_CHECK',
          stateName: 'Micro-Deposit Check',
          stateType: 'SYSTEM_TASK',
          layout: { x: 460, y: 120 },
          execution: {
            serviceCode: 'PAYMENT_SERVICE',
            endpoint: '/api/v1/payment/verify-deposit',
            handlerType: 'REST',
            httpMethod: 'POST',
            timeoutMs: 10000
          },
          transitions: [{ transitionCode: 'T_P3', fromState: 'DEPOSIT_CHECK', toState: 'END', actionCode: '*' }]
        },
        {
          stateCode: 'END',
          stateName: 'Active Merchant',
          stateType: 'TERMINAL_SUCCESS',
          layout: { x: 700, y: 150 },
          transitions: []
        }
      ]
    };
    this.workflowConfig.set(config);
    this.selectedState.set(config.states[1]);
    this.historyStack = [JSON.stringify(config)];
    this.historyIndex.set(0);
    this.historyLength.set(1);
    this.runValidation();
  }

  private initDefaultPartnerOnboarding(): void {
    this.loadPartnerOnboardingTemplate();
  }

  loadDefinition(refId: string): void {
    this.workflowService.getDefinition({ referenceId: refId }).subscribe({
      next: def => {
        this.definition.set(def);
        let config = def?.configuration;
        if (typeof config === 'string') {
          try {
            config = JSON.parse(config);
          } catch (e) {
            console.error('Failed to parse workflow configuration string', e);
          }
        }
        if (!config || !config.states || config.states.length === 0) {
          this.initDefaultPartnerOnboarding();
          return;
        }
        this.workflowConfig.set(config);
        if (config.states?.length) {
          this.selectedState.set(config.states[0]);
        }
        this.historyStack = [JSON.stringify(config)];
        this.historyIndex.set(0);
        this.historyLength.set(1);
        this.runValidation();
        this.loadVersions(def.workflowCode);
      },
      error: () => this.initDefaultPartnerOnboarding()
    });
  }

  // ==========================================
  // VERSIONING & BACKEND INTEGRATION
  // ==========================================
  toggleVersionMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.showVersionMenu.update(v => !v);
  }

  selectVersion(v: WorkflowDefinitionSummary): void {
    this.showVersionMenu.set(false);
    this.loadDefinition(v.referenceId);
  }

  loadVersions(workflowCode: string): void {
    if (!workflowCode) return;
    this.workflowService.getVersions({ workflowCode }).subscribe({
      next: list => this.versions.set(list || []),
      error: err => console.warn('Could not load version history', err)
    });
  }

  createNewVersion(): void {
    const code = this.workflowConfig()?.workflowCode || 'PARTNER_ONBOARDING';
    const def = this.definition();
    this.saving.set(true);
    this.workflowService.createVersion({
      workflowCode: code,
      referenceId: def?.referenceId,
      actor: 'ADMIN'
    }).subscribe({
      next: newDef => {
        this.saving.set(false);
        this.showVersionMenu.set(false);
        this.loadDefinition(newDef.referenceId);
        this.loadVersions(code);
      },
      error: err => {
        this.saving.set(false);
        console.error('Failed to create new version', err);
      }
    });
  }

  saveDraft(): void {
    if (this.isPublished()) {
      if (confirm('Published workflow versions are immutable and cannot be modified directly. Would you like to create a new draft version instead?')) {
        this.createNewVersion();
      }
      return;
    }

    const def = this.definition();
    const config = this.workflowConfig();
    if (!config) return;

    this.saving.set(true);
    this.workflowService
      .saveDefinition({
        referenceId: def?.referenceId,
        workflowCode: config.workflowCode,
        workflowName: config.workflowName,
        description: config.description,
        configuration: config,
        actor: 'ADMIN'
      })
      .subscribe({
        next: updated => {
          this.saving.set(false);
          this.definition.set(updated);
          this.loadVersions(config.workflowCode);
        },
        error: () => this.saving.set(false)
      });
  }

  publish(): void {
    const def = this.definition();
    if (!def) {
      this.saveDraft();
      return;
    }

    this.publishing.set(true);
    this.workflowService
      .publishDefinition({ referenceId: def.referenceId, actor: 'ADMIN' })
      .subscribe({
        next: updated => {
          this.publishing.set(false);
          this.definition.set(updated);
          this.showValidationDrawer.set(false);
          this.loadVersions(updated.workflowCode);
        },
        error: () => {
          this.publishing.set(false);
          this.showValidationDrawer.set(true);
        }
      });
  }

  runValidation(): void {
    const config = this.workflowConfig();
    if (!config) return;
    this.workflowService.validateDefinition({ configuration: config }).subscribe({
      next: res => this.validation.set(res),
      error: () => {}
    });
  }

  toggleValidationDrawer(): void {
    this.runValidation();
    this.showValidationDrawer.update(v => !v);
  }

  testInSimulator(): void {
    const code = this.workflowConfig()?.workflowCode || 'PARTNER_ONBOARDING';
    this.router.navigate(['/workflows/simulator'], { queryParams: { workflowCode: code } });
  }

  exportJson(): void {
    const config = this.workflowConfig();
    if (!config) return;
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.workflowCode.toLowerCase()}-config.json`;
    a.click();
    window.URL.revokeObjectURL(url);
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
        reason: 'Inactivated from Workflow Designer'
      })
      .subscribe({
        next: updated => {
          this.inactivating.set(false);
          this.showInactivateModal.set(false);
          this.definition.set(updated);
          this.loadVersions(def.workflowCode);
        },
        error: err => {
          this.inactivating.set(false);
          console.error('Failed to inactivate workflow', err);
        }
      });
  }
}
