import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  ElementRef,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  StateConfig,
  StateType,
  TransitionConfig,
  WorkflowConfig
} from '../../../models/workflow.models';

export interface CanvasTransitionItem {
  id: string;
  path: string;
  midX: number;
  midY: number;
  lineClass: string;
  markerId: string;
  label: string;
  labelWidth: number;
  badgeBg: string;
  badgeStroke: string;
  badgeText: string;
  transition: TransitionConfig;
}

export interface CanvasContextMenuData {
  visible: boolean;
  x: number;
  y: number;
  targetType: 'STATE' | 'CANVAS' | 'TRANSITION';
  state: StateConfig | null;
  transition: TransitionConfig | null;
}

@Component({
  selector: 'app-workflow-canvas',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main
      class="canvas-area"
      #canvasArea
      [class.has-grid]="showGrid"
      (mousedown)="onCanvasMouseDown($event)"
      (mousemove)="onCanvasMouseMove($event)"
      (mouseup)="onCanvasMouseUp()"
      (contextmenu)="onCanvasContextMenu($event)"
    >
      <!-- Scroll Extent to ensure 4500x3000 canvas pan/scroll in all directions -->
      <div class="canvas-scroll-extent" style="position: absolute; width: 4500px; height: 3000px; pointer-events: none; z-index: 0;"></div>

      <!-- Rubberband Link Helper Toast -->
      @if (connectingSourceState()) {
        <div class="connecting-hint-badge animate-fade-in">
          <span class="pulse-dot"></span>
          <span>Connecting from <strong>{{ connectingSourceState()?.stateCode }}</strong> &rarr; Release on destination state to link</span>
        </div>
      }

      @if (toastMessage()) {
        <div class="link-success-toast animate-fade-in">
          {{ toastMessage() }}
        </div>
      }

      <!-- Empty Canvas Starter Banner -->
      @if (isDraftMinimal()) {
        <div class="empty-canvas-helper">
          <div class="helper-content">
            <span class="helper-badge">Starter Template</span>
            <h3>Load Complete Workflow</h3>
            <p>This draft is empty or contains placeholder states. Load the complete 12-state Partner Onboarding Flow with parallel KYC branches and decision branching in one click.</p>
            <button class="btn-load-flow" (click)="loadStarterTemplate.emit()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
                <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                <polyline points="2 17 12 22 22 17"/>
                <polyline points="2 12 12 17 22 12"/>
              </svg>
              Load Partner Onboarding Flow (12 States)
            </button>
          </div>
        </div>
      }

      <!-- SVG Layer for Transitions & Connections -->
      <svg
        class="canvas-svg-layer"
        width="4500"
        height="3000"
        [style.transform]="'scale(' + zoom + ')'"
        style="transform-origin: 0 0;"
      >
        <defs>
          <marker id="arrow-success" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#10b981"/>
          </marker>
          <marker id="arrow-failure" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444"/>
          </marker>
          <marker id="arrow-conditional" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#06b6d4"/>
          </marker>
          <marker id="arrow-default" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/>
          </marker>
          <marker id="arrow-selected" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#4f46e5"/>
          </marker>
        </defs>

        <!-- Dynamic Drag-to-Connect Rubberband Line -->
        @if (connectingSourceState()) {
          <path
            [attr.d]="getConnectingRubberbandPath()"
            class="transition-rubberband-line"
            marker-end="url(#arrow-selected)"
          />
        }

        <!-- Active Transition Lines & Arrows -->
        @for (conn of canvasTransitions(); track conn.id) {
          <g
            class="transition-group"
            (click)="onTransitionClicked(conn.transition, $event)"
            (contextmenu)="onTransitionContextMenu(conn.transition, $event)"
          >
            <!-- Hover trigger wider invisible path -->
            <path
              [attr.d]="conn.path"
              class="transition-hover-target"
            />
            <!-- Visible Styled Transition Path -->
            <path
              [attr.d]="conn.path"
              class="transition-line"
              [ngClass]="conn.lineClass"
              [class.selected]="selectedTransition?.transitionCode === conn.transition.transitionCode"
              [attr.marker-end]="'url(#' + (selectedTransition?.transitionCode === conn.transition.transitionCode ? 'arrow-selected' : conn.markerId) + ')'"
            />

            <!-- Attached Action Label / Badge -->
            @if (conn.label) {
              <g class="transition-label-badge" [attr.transform]="'translate(' + conn.midX + ',' + conn.midY + ')'">
                <rect
                  [attr.x]="-(conn.labelWidth / 2)"
                  y="-11"
                  [attr.width]="conn.labelWidth"
                  height="22"
                  rx="11"
                  [attr.fill]="selectedTransition?.transitionCode === conn.transition.transitionCode ? '#4f46e5' : conn.badgeBg"
                  [attr.stroke]="selectedTransition?.transitionCode === conn.transition.transitionCode ? '#4338ca' : conn.badgeStroke"
                  stroke-width="1.5"
                />
                <text
                  x="0"
                  y="4"
                  text-anchor="middle"
                  fill="#ffffff"
                  font-size="11"
                  font-weight="700"
                >
                  {{ conn.label }}
                </text>
              </g>
            }
          </g>
        }
      </svg>

      <!-- Interactive States DOM Layer -->
      <div
        class="states-layer"
        [style.transform]="'scale(' + zoom + ')'"
        style="transform-origin: 0 0;"
      >
        @for (st of workflowConfig?.states || []; track st.stateCode; let idx = $index) {
          <!-- START STATE (Circular Green) -->
          @if (st.stateType === 'INITIAL' || st.stateCode === 'START') {
            <div
              class="circle-state start-state"
              [class.selected]="selectedState?.stateCode === st.stateCode"
              [class.drag-target-hover]="hoveredTargetState()?.stateCode === st.stateCode"
              [style.left.px]="st.layout?.x || 50"
              [style.top.px]="st.layout?.y || 140"
              (mousedown)="onStateMouseDown(st, $event)"
              (click)="onStateClicked(st, $event)"
              (mouseup)="onStateMouseUp(st, $event)"
              (mouseenter)="onStateMouseEnter(st)"
              (mouseleave)="onStateMouseLeave(st)"
              (contextmenu)="onStateContextMenu(st, $event)"
              title="Start State (Drag '+' to link to first state)"
            >
              <div class="circle-state-inner">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3"/>
                </svg>
              </div>
              <!-- Output Port Handle -->
              <div
                class="state-port-handle output-port-round"
                (mousedown)="startConnecting(st, $event)"
                title="Click and drag to link to destination state"
              >
                +
              </div>
              <span class="state-bottom-label">START</span>
            </div>
          }

          <!-- END STATE (Circular Red) -->
          @else if (st.stateType === 'TERMINAL_SUCCESS' || st.stateType === 'TERMINAL_REJECT' || st.stateCode === 'END') {
            <div
              class="circle-state end-state"
              [class.selected]="selectedState?.stateCode === st.stateCode"
              [class.drag-target-hover]="hoveredTargetState()?.stateCode === st.stateCode"
              [style.left.px]="st.layout?.x || 1040"
              [style.top.px]="st.layout?.y || 570"
              (mousedown)="onStateMouseDown(st, $event)"
              (click)="onStateClicked(st, $event)"
              (mouseup)="onStateMouseUp(st, $event)"
              (mouseenter)="onStateMouseEnter(st)"
              (mouseleave)="onStateMouseLeave(st)"
              (contextmenu)="onStateContextMenu(st, $event)"
              title="Workflow End"
            >
              <!-- Inbound Port -->
              <div
                class="state-port-handle input-port-round"
                [class.input-target-ready]="connectingSourceState() && connectingSourceState()?.stateCode !== st.stateCode"
                title="Inbound transition port"
              >
                &bull;
              </div>
              <div class="circle-state-inner">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <rect x="5" y="5" width="14" height="14" rx="2"/>
                </svg>
              </div>
              <span class="state-bottom-label">END</span>
            </div>
          }

          <!-- DECISION STATE (Diamond Shape) -->
          @else if (st.stateType === 'DECISION') {
            <div
              class="diamond-state-wrapper"
              [class.selected]="selectedState?.stateCode === st.stateCode"
              [class.drag-target-hover]="hoveredTargetState()?.stateCode === st.stateCode"
              [style.left.px]="st.layout?.x || 770"
              [style.top.px]="st.layout?.y || 245"
              (mousedown)="onStateMouseDown(st, $event)"
              (click)="onStateClicked(st, $event)"
              (mouseup)="onStateMouseUp(st, $event)"
              (mouseenter)="onStateMouseEnter(st)"
              (mouseleave)="onStateMouseLeave(st)"
              (contextmenu)="onStateContextMenu(st, $event)"
              title="Decision State: Branch Yes / No"
            >
              <!-- Inbound Port at Top -->
              <div
                class="state-port-handle diamond-port-top"
                [class.input-target-ready]="connectingSourceState() && connectingSourceState()?.stateCode !== st.stateCode"
                title="Inbound transition port"
              >
                &bull;
              </div>
              <div class="diamond-shape"></div>
              <div class="diamond-content">
                <span class="diamond-type-pill">DECISION</span>
                <span class="diamond-title">{{ st.stateName || 'Decision' }}</span>
                <span class="diamond-code">{{ st.stateCode }}</span>
              </div>

              <!-- Output Branch Ports -->
              <div
                class="state-port-handle diamond-port-right"
                (mousedown)="startConnecting(st, $event)"
                title="Drag to create No / Alternate branch"
              >
                +
              </div>
              <div
                class="state-port-handle diamond-port-left"
                (mousedown)="startConnecting(st, $event)"
                title="Drag to create Yes branch"
              >
                +
              </div>
            </div>
          }

          <!-- STANDARD STATE CARD (User Task, System Task, Fork, Join, Wait, Review) -->
          @else {
            <div
              class="state-card"
              [class.selected]="selectedState?.stateCode === st.stateCode"
              [class.drag-target-hover]="hoveredTargetState()?.stateCode === st.stateCode"
              [class.user-task-state]="st.stateType === 'INPUT'"
              [class.system-task-state]="st.stateType === 'SYSTEM_TASK'"
              [class.fork-state]="st.stateType === 'FORK'"
              [class.join-state]="st.stateType === 'JOIN'"
              [class.review-state]="st.stateType === 'HUMAN_REVIEW'"
              [class.wait-state]="st.stateType === 'WAIT'"
              [style.left.px]="st.layout?.x || 200"
              [style.top.px]="st.layout?.y || 150"
              (mousedown)="onStateMouseDown(st, $event)"
              (click)="onStateClicked(st, $event)"
              (mouseup)="onStateMouseUp(st, $event)"
              (mouseenter)="onStateMouseEnter(st)"
              (mouseleave)="onStateMouseLeave(st)"
              (contextmenu)="onStateContextMenu(st, $event)"
            >
              <!-- Inbound Port on Left Edge -->
              <div
                class="state-port-handle input-port-card"
                [class.input-target-ready]="connectingSourceState() && connectingSourceState()?.stateCode !== st.stateCode"
                title="Inbound transition port"
              >
                &bull;
              </div>

              <!-- Outbound Port Handle on Right Edge -->
              <div
                class="state-port-handle output-port-card"
                (mousedown)="startConnecting(st, $event)"
                title="Drag to link to next state"
              >
                +
              </div>

              <!-- Order / Index Badge -->
              <div class="state-order-badge">{{ idx + 1 }}</div>

              <!-- State Card Header -->
              <div class="state-card-header">
                <div class="state-type-icon-box" [ngClass]="getCardIconClass(st.stateType)">
                  <div [innerHTML]="getStateIconSvg(st.stateType)"></div>
                </div>
                <div class="state-card-title-col">
                  <span class="card-state-code">{{ st.stateCode }}</span>
                  <span class="card-state-name">{{ st.stateName }}</span>
                </div>
              </div>

              <div class="state-card-divider"></div>

              <!-- State Card Content Summary -->
              <div class="state-card-body">
                @if (st.stateType === 'INPUT' || st.stateType === 'HUMAN_REVIEW') {
                  <div class="card-meta-row">
                    <span class="meta-label">Fields:</span>
                    <strong class="meta-val">{{ st.fields?.length || 0 }} defined</strong>
                  </div>
                  @if (st.assigneeRole) {
                    <div class="card-meta-row">
                      <span class="meta-label">Role:</span>
                      <span class="meta-val role-text">{{ st.assigneeRole }}</span>
                    </div>
                  }
                } @else if (st.stateType === 'SYSTEM_TASK') {
                  <div class="card-meta-row">
                    <span class="meta-label">Service:</span>
                    <strong class="meta-val svc-text">{{ st.execution?.serviceCode || 'KYC_SERVICE' }}</strong>
                  </div>
                  <div class="card-meta-row">
                    <span class="meta-label">Handler:</span>
                    <span class="meta-val code-text">{{ getEndpointSnippet(st) }}</span>
                  </div>
                } @else if (st.stateType === 'FORK') {
                  <div class="card-meta-row">
                    <strong class="meta-val branch-text">Parallel Split</strong>
                    <span class="meta-sub">({{ st.transitions?.length || 0 }} branches)</span>
                  </div>
                } @else if (st.stateType === 'JOIN') {
                  <div class="card-meta-row">
                    <strong class="meta-val branch-text">Wait & Join</strong>
                    <span class="meta-sub">(All branches)</span>
                  </div>
                } @else if (st.stateType === 'WAIT') {
                  <div class="card-meta-row">
                    <span class="meta-label">Wait / Delay</span>
                  </div>
                }
              </div>
            </div>
          }
        }
      </div>

      <!-- Right-Click Context Menu -->
      @if (contextMenu.visible) {
        <div
          class="canvas-context-menu animate-scale-up"
          [style.left.px]="contextMenu.x"
          [style.top.px]="contextMenu.y"
          (mousedown)="$event.stopPropagation()"
          (click)="$event.stopPropagation()"
        >
          <!-- State Context Menu -->
          @if (contextMenu.targetType === 'STATE' && contextMenu.state) {
            <div class="ctx-header">{{ contextMenu.state.stateCode }}</div>
            <button type="button" class="ctx-item" (click)="duplicateState(contextMenu.state)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
              <span>Duplicate State</span>
            </button>
            <button type="button" class="ctx-item" (click)="openRenameModal(contextMenu.state)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
              <span>Rename State</span>
            </button>
            <button type="button" class="ctx-item" (click)="selectState(contextMenu.state); closeContextMenu()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
              <span>Edit Configuration</span>
            </button>
            <div class="ctx-divider"></div>
            <button type="button" class="ctx-item ctx-danger" (click)="deleteState(contextMenu.state)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
              <span>Delete State</span>
            </button>
          }

          <!-- Transition Context Menu -->
          @if (contextMenu.targetType === 'TRANSITION' && contextMenu.transition) {
            <div class="ctx-header">Transition: {{ contextMenu.transition.actionCode }}</div>
            <button type="button" class="ctx-item ctx-danger" (click)="deleteTransition(contextMenu.transition)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
              <span>Delete Transition</span>
            </button>
          }

          <!-- Canvas Context Menu -->
          @if (contextMenu.targetType === 'CANVAS') {
            <div class="ctx-header">Canvas Actions</div>
            <button type="button" class="ctx-item" (click)="loadStarterTemplate.emit(); closeContextMenu()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                <polyline points="2 17 12 22 22 17"/>
                <polyline points="2 12 12 17 22 12"/>
              </svg>
              <span>Load Partner Onboarding Flow</span>
            </button>
            <div class="ctx-divider"></div>
            <button type="button" class="ctx-item" (click)="addState.emit('INPUT'); closeContextMenu()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
              <span>Add User Task</span>
            </button>
            <button type="button" class="ctx-item" (click)="addState.emit('SYSTEM_TASK'); closeContextMenu()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
              <span>Add System Task</span>
            </button>
            <button type="button" class="ctx-item" (click)="addState.emit('DECISION'); closeContextMenu()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <path d="M12 2l10 10-10 10L2 12z"/>
              </svg>
              <span>Add Decision State</span>
            </button>
            <div class="ctx-divider"></div>
            <button type="button" class="ctx-item" (click)="autoAlign.emit(); closeContextMenu()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ctx-svg">
                <line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="3" y2="18"/>
              </svg>
              <span>Auto-Align States</span>
            </button>
          }
        </div>
      }
    </main>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
      position: relative;
      overflow: hidden;
    }

    .canvas-area {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: auto;
      background-color: var(--canvas-bg, #f8fafc);
      user-select: none;

      &.has-grid {
        background-image: radial-gradient(var(--canvas-dots, #cbd5e1) 1.2px, transparent 1.2px);
        background-size: 24px 24px;
      }
    }

    .connecting-hint-badge {
      position: sticky;
      top: 14px;
      left: 18px;
      z-index: 50;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      background: var(--color-primary, #4f46e5);
      color: #ffffff;
      border-radius: 20px;
      font-size: 11.5px;
      box-shadow: 0 4px 14px rgba(79, 70, 229, 0.35);
      pointer-events: none;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #818cf8;
      animation: pulseDot 1.4s infinite;
    }

    @keyframes pulseDot {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.6); opacity: 0.5; }
    }

    .link-success-toast {
      position: sticky;
      top: 14px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 50;
      display: inline-flex;
      padding: 6px 16px;
      background: #10b981;
      color: #ffffff;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);
      pointer-events: none;
    }

    .empty-canvas-helper {
      position: absolute;
      top: 120px;
      left: 200px;
      z-index: 10;
      max-width: 440px;
      padding: 24px;
      background: var(--bg-surface);
      border: 1px dashed var(--border-default);
      border-radius: 12px;
      box-shadow: var(--shadow-lg);

      h3 {
        margin: 8px 0 6px;
        font-size: 16px;
        font-weight: 700;
        color: var(--text-primary);
      }

      p {
        margin: 0 0 16px;
        font-size: 12px;
        color: var(--text-muted);
        line-height: 1.5;
      }
    }

    .helper-badge {
      display: inline-block;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 2px 8px;
      border-radius: 12px;
      background: var(--color-primary-light);
      color: var(--color-primary);
    }

    .btn-load-flow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: var(--color-primary);
      color: #ffffff;
      border: none;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: var(--color-primary-hover);
      }
    }

    .btn-icon {
      width: 15px;
      height: 15px;
    }

    .canvas-svg-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 4500px;
      height: 3000px;
      pointer-events: none;
      z-index: 2;
    }

    .transition-group {
      pointer-events: auto;
      cursor: pointer;
    }

    .transition-hover-target {
      fill: none;
      stroke: transparent;
      stroke-width: 16px;
    }

    .transition-line {
      fill: none;
      stroke-width: 2px;
      transition: stroke 140ms ease, stroke-width 140ms ease;

      &.line-success { stroke: #10b981; }
      &.line-failure { stroke: #ef4444; }
      &.line-conditional { stroke: var(--color-accent); }
      &.line-default { stroke: #64748b; }

      &.selected {
        stroke: var(--color-primary);
        stroke-width: 3.5px;
      }

      &:hover {
        stroke-width: 3.5px;
      }
    }

    .transition-rubberband-line {
      fill: none;
      stroke: var(--color-primary);
      stroke-width: 2.5px;
      stroke-dasharray: 6 4;
      animation: dashMove 1s linear infinite;
    }

    @keyframes dashMove {
      to { stroke-dashoffset: -20; }
    }

    .transition-label-badge {
      cursor: pointer;
      user-select: none;
      transition: transform 120ms ease;

      &:hover {
        transform: scale(1.08);
      }
    }

    /* States DOM Layer */
    .states-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 4500px;
      height: 3000px;
      pointer-events: none;
      z-index: 3;
    }

    /* Base Port Handle */
    .state-port-handle {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      color: #ffffff;
      border-radius: 50%;
      cursor: crosshair;
      user-select: none;
      transition: all 140ms ease;
      z-index: 10;
    }

    /* START / END CIRCULAR STATES */
    .circle-state {
      position: absolute;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: auto;
      cursor: move;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12);
      transition: box-shadow 160ms ease, border-color 160ms ease;

      &.start-state {
        background: #10b981;
        color: #ffffff;
        border: 3px solid var(--bg-surface);

        &.selected {
          box-shadow: 0 0 0 3px #4f46e5, 0 8px 20px rgba(79, 70, 229, 0.35);
        }
      }

      &.end-state {
        background: #ef4444;
        color: #ffffff;
        border: 3px solid var(--bg-surface);

        &.selected {
          box-shadow: 0 0 0 3px #4f46e5, 0 8px 20px rgba(79, 70, 229, 0.35);
        }
      }

      &.drag-target-hover {
        transform: scale(1.15);
        box-shadow: 0 0 0 4px #818cf8;
      }
    }

    .circle-state-inner {
      width: 22px;
      height: 22px;
      display: flex;
      align-items: center;
      justify-content: center;

      svg {
        width: 100%;
        height: 100%;
      }
    }

    .output-port-round {
      right: -8px;
      top: 14px;
      width: 20px;
      height: 20px;
      background: var(--color-primary, #4f46e5);
      font-size: 15px;

      &:hover {
        transform: scale(1.25);
        background: var(--color-primary-dark, #4338ca);
      }
    }

    .input-port-round {
      left: -8px;
      top: 14px;
      width: 20px;
      height: 20px;
      background: #475569;
      font-size: 16px;

      &.input-target-ready {
        background: #10b981;
        animation: pulsePort 1s infinite;
      }
    }

    .state-bottom-label {
      position: absolute;
      bottom: -18px;
      font-size: 10.5px;
      font-weight: 700;
      color: #475569;
      letter-spacing: 0.04em;
    }

    /* DECISION STATE (Diamond) */
    .diamond-state-wrapper {
      position: absolute;
      width: 120px;
      height: 110px;
      pointer-events: auto;
      cursor: move;
      display: flex;
      align-items: center;
      justify-content: center;

      &.selected .diamond-shape {
        border-color: #4f46e5;
        box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.25), 0 8px 24px rgba(15, 23, 42, 0.14);
      }

      &.drag-target-hover .diamond-shape {
        border-color: #818cf8;
        transform: rotate(45deg) scale(1.08);
      }
    }

    .diamond-shape {
      position: absolute;
      width: 78px;
      height: 78px;
      background: var(--bg-surface);
      border: 2px solid #f59e0b;
      transform: rotate(45deg);
      border-radius: 10px;
      box-shadow: var(--shadow-sm);
      transition: all 140ms ease;
    }

    .diamond-content {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 0 6px;
      max-width: 90px;
    }

    .diamond-type-pill {
      font-size: 8.5px;
      font-weight: 800;
      color: #d97706;
      letter-spacing: 0.03em;
    }

    .diamond-title {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-primary);
      line-height: 1.2;
      margin: 2px 0 1px;
    }

    .diamond-code {
      font-size: 9px;
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
      color: var(--text-muted);
    }

    .diamond-port-top {
      top: 6px;
      left: 50px;
      width: 18px;
      height: 18px;
      background: #475569;
      font-size: 14px;
    }

    .diamond-port-left {
      left: 6px;
      top: 46px;
      width: 18px;
      height: 18px;
      background: #10b981;
      font-size: 14px;

      &:hover { transform: scale(1.2); }
    }

    .diamond-port-right {
      right: 6px;
      top: 46px;
      width: 18px;
      height: 18px;
      background: #ef4444;
      font-size: 14px;

      &:hover { transform: scale(1.2); }
    }

    /* STANDARD STATE CARD */
    .state-card {
      position: absolute;
      width: 195px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-sm);
      pointer-events: auto;
      cursor: move;
      transition: box-shadow 200ms cubic-bezier(0.16, 1, 0.3, 1), border-color 160ms ease, transform 200ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        border-color: var(--border-hover);
        transform: translateY(-2px);
        box-shadow: var(--shadow-md);
      }

      &.selected {
        border-color: var(--color-primary);
        transform: translateY(-2px);
        box-shadow: 0 0 0 2.5px var(--color-primary), var(--shadow-lg);
      }

      &.drag-target-hover {
        border-color: #818cf8;
        transform: scale(1.03);
      }

      &.user-task-state { border-top: 3px solid var(--color-primary, #4f46e5); }
      &.system-task-state { border-top: 3px solid #9333ea; }
      &.fork-state { border-top: 3px solid #8b5cf6; }
      &.join-state { border-top: 3px solid #8b5cf6; }
      &.review-state { border-top: 3px solid #d97706; }
      &.wait-state { border-top: 3px solid #06b6d4; }
    }

    .state-order-badge {
      position: absolute;
      top: -9px;
      left: 50%;
      transform: translateX(-50%);
      width: 18px;
      height: 18px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 50%;
      font-size: 9.5px;
      font-weight: 700;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .input-port-card {
      left: -9px;
      top: 38px;
      width: 18px;
      height: 18px;
      background: #64748b;
      font-size: 15px;

      &.input-target-ready {
        background: #10b981;
        animation: pulsePort 1s infinite;
      }
    }

    .output-port-card {
      right: -9px;
      top: 38px;
      width: 18px;
      height: 18px;
      background: var(--color-primary, #4f46e5);
      font-size: 15px;

      &:hover {
        transform: scale(1.25);
        background: var(--color-primary-dark, #4338ca);
      }
    }

    @keyframes pulsePort {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.3); }
    }

    .state-card-header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 10px 8px;
    }

    .state-type-icon-box {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      &.icon-user { background: rgba(99, 102, 241, 0.12); color: var(--color-primary, #4f46e5); }
      &.icon-system { background: #f3e8ff; color: #9333ea; }
      &.icon-fork { background: #ede9fe; color: #8b5cf6; }
      &.icon-join { background: #ede9fe; color: #8b5cf6; }
      &.icon-review { background: #fef3c7; color: #d97706; }
      &.icon-wait { background: #cffafe; color: #0891b2; }

      ::ng-deep svg {
        width: 15px;
        height: 15px;
      }
    }

    .state-card-title-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .card-state-code {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      letter-spacing: -0.01em;
    }

    .card-state-name {
      font-size: 10px;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .state-card-divider {
      height: 1px;
      background: var(--border-subtle);
      margin: 0 8px;
    }

    .state-card-body {
      padding: 6px 10px 8px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .card-meta-row {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 10.5px;
    }

    .meta-label {
      color: var(--text-muted);
    }

    .meta-val {
      color: var(--text-secondary);

      &.role-text { color: #d97706; }
      &.svc-text { color: #9333ea; }
      &.code-text {
        font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-size: 10px;
        color: var(--color-primary);
      }
      &.branch-text { color: #8b5cf6; }
    }

    .meta-sub {
      color: var(--text-muted);
      font-size: 10px;
    }

    /* Context Menu */
    .canvas-context-menu {
      position: fixed;
      z-index: 1000;
      min-width: 180px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 8px;
      box-shadow: var(--shadow-lg);
      padding: 4px;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .ctx-header {
      padding: 6px 10px 4px;
      font-size: 10.5px;
      font-weight: 700;
      color: var(--text-muted);
      border-bottom: 1px solid var(--border-subtle);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .ctx-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      border: none;
      background: transparent;
      border-radius: 5px;
      font-size: 11.5px;
      font-weight: 500;
      color: var(--text-secondary);
      cursor: pointer;
      text-align: left;
      transition: all 120ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        color: var(--text-primary);
      }

      &.ctx-danger {
        color: var(--color-danger);

        &:hover {
          background: var(--color-danger-bg);
        }
      }
    }

    .ctx-svg {
      width: 14px;
      height: 14px;
    }

    .ctx-divider {
      height: 1px;
      background: var(--border-subtle);
      margin: 3px 0;
    }

    @keyframes scaleUp {
      from { transform: scale(0.96); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    .animate-scale-up { animation: scaleUp 140ms ease forwards; }
    .animate-fade-in { animation: fadeIn 180ms ease forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  `]
})
export class WorkflowCanvasComponent {
  private readonly _workflowConfig = signal<WorkflowConfig | null>(null);

  @Input()
  set workflowConfig(val: WorkflowConfig | null) {
    this._workflowConfig.set(val);
  }
  get workflowConfig(): WorkflowConfig | null {
    return this._workflowConfig();
  }

  @Input() selectedState: StateConfig | null = null;
  @Input() selectedTransition: TransitionConfig | null = null;
  @Input() zoom = 1;
  @Input() showGrid = true;

  @Output() stateSelected = new EventEmitter<StateConfig>();
  @Output() transitionSelected = new EventEmitter<TransitionConfig>();
  @Output() stateMoved = new EventEmitter<StateConfig>();
  @Output() stateModified = new EventEmitter<void>();
  @Output() addState = new EventEmitter<StateType>();
  @Output() deleteStateReq = new EventEmitter<StateConfig>();
  @Output() duplicateStateReq = new EventEmitter<StateConfig>();
  @Output() renameStateReq = new EventEmitter<StateConfig>();
  @Output() deleteTransitionReq = new EventEmitter<TransitionConfig>();
  @Output() autoAlign = new EventEmitter<void>();
  @Output() loadStarterTemplate = new EventEmitter<void>();

  @ViewChild('canvasArea') canvasArea!: ElementRef<HTMLElement>;

  // Reactive signal tracking layout changes so computed transitions re-evaluate dynamically on mouse move!
  readonly layoutRevision = signal<number>(0);

  // Dragging state tracking
  draggingState: StateConfig | null = null;
  dragOffset = { x: 0, y: 0 };
  hasActuallyMoved = false;

  // Drag-to-connect linking
  readonly connectingSourceState = signal<StateConfig | null>(null);
  connectingMousePos = { x: 0, y: 0 };
  readonly hoveredTargetState = signal<StateConfig | null>(null);
  readonly toastMessage = signal<string>('');

  // Context Menu State
  contextMenu: CanvasContextMenuData = {
    visible: false,
    x: 0,
    y: 0,
    targetType: 'CANVAS',
    state: null,
    transition: null
  };

  /**
   * Dynamically calculates SVG paths, arrowheads, and action pills for all transitions.
   * Tracks layoutRevision so it recalculates on every mouse move while dragging!
   */
  readonly canvasTransitions = computed<CanvasTransitionItem[]>(() => {
    // Read layoutRevision to ensure dynamic reactivity during drag!
    this.layoutRevision();
    const config = this._workflowConfig();
    if (!config || !config.states) return [];

    const stateMap = new Map<string, StateConfig>();
    for (const s of config.states) {
      stateMap.set(s.stateCode, s);
    }

    const conns: CanvasTransitionItem[] = [];

    for (const s of config.states) {
      if (!s.transitions) continue;
      for (const t of s.transitions) {
        const target = stateMap.get(t.toState);
        if (!target) continue;

        const isStart = s.stateType === 'INITIAL' || s.stateCode === 'START';
        const isTargetEnd = target.stateType === 'TERMINAL_SUCCESS' || target.stateType === 'TERMINAL_REJECT' || target.stateCode === 'END';
        const isDecision = s.stateType === 'DECISION';
        const isFork = s.stateType === 'FORK';

        let x1 = (s.layout?.x || 100) + 195;
        let y1 = (s.layout?.y || 100) + 47;
        let x2 = target.layout?.x || 100;
        let y2 = (target.layout?.y || 100) + 47;

        if (isStart) {
          x1 = (s.layout?.x || 50) + 48;
          y1 = (s.layout?.y || 140) + 24;
        }

        if (isDecision) {
          if (t.actionCode?.toLowerCase() === 'yes') {
            x1 = (s.layout?.x || 770) + 15;
            y1 = (s.layout?.y || 245) + 55;
          } else {
            x1 = (s.layout?.x || 770) + 105;
            y1 = (s.layout?.y || 245) + 55;
          }
        }

        if (isTargetEnd) {
          x2 = target.layout?.x || 1040;
          y2 = (target.layout?.y || 570) + 24;
        }

        let path = '';
        let midX = (x1 + x2) / 2;
        let midY = (y1 + y2) / 2;

        if (isDecision && t.actionCode?.toLowerCase() === 'yes') {
          midX = x1 - 160;
          midY = y1 + 10;
          path = `M ${x1} ${y1} H ${x2 + 95} V ${y2 - 25} V ${y2}`;
        } else if (isDecision && t.actionCode?.toLowerCase() === 'no') {
          midX = x1 + 45;
          midY = y1 + 65;
          path = `M ${x1} ${y1} H ${x1 + 30} V ${y2} H ${x2 + 100}`;
        } else if (isFork) {
          path = `M ${x1 - 95} ${y1 + 35} V ${y1 + 50} H ${x2 + 95} V ${y2}`;
          midX = (x1 + x2) / 2;
          midY = y1 + 50;
        } else {
          // Normal curve with dx easing
          const dx = Math.max(40, Math.abs(x2 - x1) * 0.5);
          path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
          // Evaluate midpoint on cubic bezier curve: B(0.5)
          midX = 0.125 * x1 + 0.375 * (x1 + dx) + 0.375 * (x2 - dx) + 0.125 * x2;
          midY = 0.125 * y1 + 0.375 * y1 + 0.375 * y2 + 0.125 * y2;
        }

        let lineClass = 'line-success';
        let markerId = 'arrow-success';
        let label = '';
        let labelWidth = 34;
        let badgeBg = '#10b981';
        let badgeStroke = '#059669';
        let badgeText = '#ffffff';

        if (t.actionCode?.toLowerCase() === 'yes') {
          label = 'Yes';
          labelWidth = 36;
          badgeBg = '#10b981';
          badgeStroke = '#059669';
          lineClass = 'line-success';
          markerId = 'arrow-success';
        } else if (t.actionCode?.toLowerCase() === 'no') {
          label = 'No';
          labelWidth = 34;
          badgeBg = '#ef4444';
          badgeStroke = '#dc2626';
          lineClass = 'line-failure';
          markerId = 'arrow-failure';
        } else if (t.actionCode && t.actionCode !== '*') {
          label = t.actionCode;
          labelWidth = Math.max(40, t.actionCode.length * 7 + 16);
          badgeBg = '#4f46e5';
          badgeStroke = '#4338ca';
          lineClass = 'line-conditional';
          markerId = 'arrow-conditional';
        }

        conns.push({
          id: `${s.stateCode}->${t.toState}`,
          path,
          midX,
          midY,
          lineClass,
          markerId,
          label,
          labelWidth,
          badgeBg,
          badgeStroke,
          badgeText,
          transition: t
        });
      }
    }

    return conns;
  });

  // ==========================================
  // MOUSE & DRAG LOGIC (WITH REAL-TIME EDGE RECALC)
  // ==========================================
  onStateMouseDown(state: StateConfig, event: MouseEvent): void {
    if (event.button === 2) return; // Right-click handled by contextmenu
    if (this.connectingSourceState()) return; // Connecting mode active
    event.stopPropagation();
    this.closeContextMenu();

    this.draggingState = state;
    this.hasActuallyMoved = false;
    const canvasCoords = this.getCanvasCoords(event);
    const sx = state.layout?.x || 150;
    const sy = state.layout?.y || 150;
    this.dragOffset = { x: canvasCoords.x - sx, y: canvasCoords.y - sy };
  }

  onCanvasMouseDown(event: MouseEvent): void {
    if (event.button === 2) return;
    this.closeContextMenu();
    this.transitionSelected.emit(undefined);
  }

  onCanvasMouseMove(event: MouseEvent): void {
    // 1. Moving connection rubberband
    if (this.connectingSourceState()) {
      const coords = this.getCanvasCoords(event);
      this.connectingMousePos = { x: coords.x, y: coords.y };
      return;
    }

    // 2. Dragging state card
    if (this.draggingState) {
      this.hasActuallyMoved = true;
      const coords = this.getCanvasCoords(event);
      if (!this.draggingState.layout) {
        this.draggingState.layout = { x: 0, y: 0 };
      }
      this.draggingState.layout.x = Math.max(20, Math.round(coords.x - this.dragOffset.x));
      this.draggingState.layout.y = Math.max(20, Math.round(coords.y - this.dragOffset.y));

      // Dynamically trigger edge recalculation on EVERY mouse move!
      this.layoutRevision.update(r => r + 1);
    }
  }

  onCanvasMouseUp(): void {
    const src = this.connectingSourceState();
    const target = this.hoveredTargetState();
    if (src && target && src.stateCode !== target.stateCode) {
      this.createLinkBetweenStates(src, target);
    }

    if (this.draggingState && this.hasActuallyMoved) {
      this.stateMoved.emit(this.draggingState);
      this.stateModified.emit();
    }

    this.connectingSourceState.set(null);
    this.hoveredTargetState.set(null);
    this.draggingState = null;
    this.hasActuallyMoved = false;
  }

  // ==========================================
  // DRAG-TO-CONNECT TRANSITIONS
  // ==========================================
  startConnecting(state: StateConfig, event: MouseEvent): void {
    event.stopPropagation();
    event.preventDefault();
    this.closeContextMenu();
    this.connectingSourceState.set(state);
    const coords = this.getCanvasCoords(event);
    this.connectingMousePos = { x: coords.x, y: coords.y };
  }

  onStateMouseEnter(state: StateConfig): void {
    if (this.connectingSourceState() && this.connectingSourceState()?.stateCode !== state.stateCode) {
      this.hoveredTargetState.set(state);
    }
  }

  onStateMouseLeave(state: StateConfig): void {
    if (this.hoveredTargetState()?.stateCode === state.stateCode) {
      this.hoveredTargetState.set(null);
    }
  }

  onStateMouseUp(state: StateConfig, event: MouseEvent): void {
    const src = this.connectingSourceState();
    if (src && src.stateCode !== state.stateCode) {
      event.stopPropagation();
      this.createLinkBetweenStates(src, state);
      this.connectingSourceState.set(null);
      this.hoveredTargetState.set(null);
    }
  }

  createLinkBetweenStates(src: StateConfig, target: StateConfig): void {
    if (!src || !target) return;
    if (!src.transitions) src.transitions = [];

    // Duplicate check
    if (src.transitions.some((t: TransitionConfig) => t.toState === target.stateCode)) {
      this.showToastMessage(`Transition ${src.stateCode} → ${target.stateCode} already exists.`);
      return;
    }

    let defaultAction = 'NEXT';
    if (src.stateType === 'DECISION') {
      defaultAction = src.transitions.length === 0 ? 'Yes' : 'No';
    } else if (src.stateType === 'SYSTEM_TASK' || src.stateType === 'FORK' || src.stateType === 'JOIN' || src.stateType === 'INITIAL') {
      defaultAction = '*';
    }

    const newTransition: TransitionConfig = {
      transitionCode: `T_${src.stateCode}_${target.stateCode}`,
      fromState: src.stateCode,
      toState: target.stateCode,
      actionCode: defaultAction,
      priority: src.transitions.length + 1,
      condition: { conditionType: 'ALWAYS_TRUE' }
    };

    src.transitions.push(newTransition);
    this.showToastMessage(`Connected ${src.stateCode} → ${target.stateCode} (${defaultAction})`);
    this.layoutRevision.update(r => r + 1);
    this.stateModified.emit();
  }

  getConnectingRubberbandPath(): string {
    const src = this.connectingSourceState();
    if (!src) return '';

    let srcX = (src.layout?.x || 100) + 195;
    let srcY = (src.layout?.y || 100) + 47;

    if (src.stateType === 'INITIAL' || src.stateCode === 'START') {
      srcX = (src.layout?.x || 50) + 48;
      srcY = (src.layout?.y || 140) + 24;
    } else if (src.stateType === 'DECISION') {
      srcX = (src.layout?.x || 770) + 105;
      srcY = (src.layout?.y || 245) + 55;
    }

    const dstX = this.connectingMousePos.x;
    const dstY = this.connectingMousePos.y;
    const dx = Math.max(30, Math.abs(dstX - srcX) * 0.5);

    return `M ${srcX} ${srcY} C ${srcX + dx} ${srcY}, ${dstX - dx} ${dstY}, ${dstX} ${dstY}`;
  }

  // ==========================================
  // SELECTION & CONTEXT MENU
  // ==========================================
  onStateClicked(state: StateConfig, event: MouseEvent): void {
    event.stopPropagation();
    this.closeContextMenu();
    this.stateSelected.emit(state);
  }

  onTransitionClicked(t: TransitionConfig, event: MouseEvent): void {
    event.stopPropagation();
    this.closeContextMenu();
    this.transitionSelected.emit(t);
  }

  onStateContextMenu(state: StateConfig, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.stateSelected.emit(state);
    this.contextMenu = {
      visible: true,
      x: Math.min(window.innerWidth - 200, event.clientX),
      y: Math.min(window.innerHeight - 240, event.clientY),
      targetType: 'STATE',
      state,
      transition: null
    };
  }

  onTransitionContextMenu(t: TransitionConfig, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.transitionSelected.emit(t);
    this.contextMenu = {
      visible: true,
      x: Math.min(window.innerWidth - 200, event.clientX),
      y: Math.min(window.innerHeight - 180, event.clientY),
      targetType: 'TRANSITION',
      state: null,
      transition: t
    };
  }

  onCanvasContextMenu(event: MouseEvent): void {
    event.preventDefault();
    this.contextMenu = {
      visible: true,
      x: Math.min(window.innerWidth - 200, event.clientX),
      y: Math.min(window.innerHeight - 240, event.clientY),
      targetType: 'CANVAS',
      state: null,
      transition: null
    };
  }

  closeContextMenu(): void {
    this.contextMenu.visible = false;
  }

  duplicateState(st: StateConfig): void {
    this.closeContextMenu();
    this.duplicateStateReq.emit(st);
  }

  openRenameModal(st: StateConfig): void {
    this.closeContextMenu();
    this.renameStateReq.emit(st);
  }

  deleteState(st: StateConfig): void {
    this.closeContextMenu();
    this.deleteStateReq.emit(st);
  }

  deleteTransition(t: TransitionConfig): void {
    this.closeContextMenu();
    this.deleteTransitionReq.emit(t);
  }

  selectState(st: StateConfig): void {
    this.stateSelected.emit(st);
  }

  // ==========================================
  // HELPERS
  // ==========================================
  private getCanvasCoords(event: MouseEvent): { x: number; y: number } {
    if (!this.canvasArea) return { x: event.clientX, y: event.clientY };
    const rect = this.canvasArea.nativeElement.getBoundingClientRect();
    const zoomVal = this.zoom || 1;
    const x = (event.clientX - rect.left + this.canvasArea.nativeElement.scrollLeft) / zoomVal;
    const y = (event.clientY - rect.top + this.canvasArea.nativeElement.scrollTop) / zoomVal;
    return { x, y };
  }

  private showToastMessage(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 3000);
  }

  isDraftMinimal(): boolean {
    const states = this.workflowConfig?.states;
    if (!states || states.length === 0) return true;
    if (states.length <= 2 && states.some((s: StateConfig) => s.stateCode === 'DRAFT_STATE' || s.stateCode.startsWith('INPUT_STATE_'))) {
      return true;
    }
    return false;
  }

  getCardIconClass(type: StateType): string {
    switch (type) {
      case 'INPUT': return 'icon-user';
      case 'SYSTEM_TASK': return 'icon-system';
      case 'FORK': return 'icon-fork';
      case 'JOIN': return 'icon-join';
      case 'HUMAN_REVIEW': return 'icon-review';
      case 'WAIT': return 'icon-wait';
      default: return 'icon-user';
    }
  }

  getStateIconSvg(type: StateType): string {
    switch (type) {
      case 'INPUT':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
      case 'SYSTEM_TASK':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
      case 'FORK':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><path d="M18 9v1a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9"/><path d="M12 12v3"/></svg>';
      case 'JOIN':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M6 15v-1a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1"/><path d="M12 12V9"/></svg>';
      case 'HUMAN_REVIEW':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/></svg>';
      case 'WAIT':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
      default:
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>';
    }
  }

  getEndpointSnippet(st: StateConfig): string {
    if (st.stateCode === 'VERIFY_PAN') return 'verifyPan';
    if (st.stateCode === 'VERIFY_GST') return 'verifyGst';
    if (st.stateCode === 'VERIFY_AADHAAR') return 'verifyAadhaar';
    if (st.stateCode === 'CREATE_PARTNER') return 'createPartner';
    if (st.stateCode === 'FINAL_APPROVAL') return 'approvePartner';
    return st.execution?.endpoint?.split('/').pop() || 'handler';
  }
}
