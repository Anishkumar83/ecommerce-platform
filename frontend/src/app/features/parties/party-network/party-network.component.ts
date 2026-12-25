import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PartyService } from '../../../core/services/party.service';
import { NotificationService } from '../../../core/services/notification.service';
import {
  NetworkNode,
  NetworkEdge,
  PartyNetworkSearchRequest,
  PartyNetworkDetailResponse,
  ValidateNetworkRelationRequest,
  OnboardPartyRequest,
  PartyRoleType,
  PartyType
} from '../../../core/models/party.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

interface NodeLayoutPosition {
  node: NetworkNode;
  x: number;
  y: number;
}

interface EdgeLayoutPath {
  edge: NetworkEdge;
  pathD: string;
  midX: number;
  midY: number;
  label: string;
}

@Component({
  selector: 'app-party-network',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    FilterBarComponent,
    DrawerComponent,
    ModalComponent,
    StatusBadgeComponent
  ],
  template: `
    <div class="party-network-page animate-fade-in">
      <app-page-header
        title="Party Ecosystem & Network Topology"
        subtitle="Role-aware commercial alliances, agency representations, creator collaborations, and consumer supply relationships"
        [breadcrumbs]="[
          { label: 'Dashboard', url: '/party/dashboard' },
          { label: 'Parties', url: '/party/people' },
          { label: 'Party Network' }
        ]"
      >
        <div class="header-actions-group">
          <button type="button" class="btn btn-secondary btn-sm" (click)="loadNetworkGraph()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
            </svg>
            Refresh
          </button>
          <button type="button" class="btn btn-secondary btn-sm" (click)="openOnboardModal()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="8.5" cy="7" r="4"/>
              <line x1="20" y1="8" x2="20" y2="14"/>
              <line x1="23" y1="11" x2="17" y2="11"/>
            </svg>
            + Quick Onboard Party
          </button>
          <button type="button" class="btn btn-primary btn-sm" (click)="openCreateRelationModal()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
              <circle cx="18" cy="5" r="3"/>
              <circle cx="6" cy="12" r="3"/>
              <circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
            + Establish Relationship
          </button>
        </div>
      </app-page-header>

      <!-- Network Stats Ribbon -->
      <div class="network-stats-ribbon surface-card">
        <div class="stat-cell">
          <span class="stat-num text-primary">{{ nodes().length }}</span>
          <span class="stat-lbl">Parties in Graph</span>
        </div>
        <div class="stat-separator"></div>
        <div class="stat-cell">
          <span class="stat-num text-indigo">{{ edges().length }}</span>
          <span class="stat-lbl">Active Linkages</span>
        </div>
        <div class="stat-separator"></div>
        <div class="stat-cell">
          <span class="stat-num text-emerald">{{ partnerCount() }}</span>
          <span class="stat-lbl">Partners</span>
        </div>
        <div class="stat-separator"></div>
        <div class="stat-cell">
          <span class="stat-num text-amber">{{ sellerCount() }}</span>
          <span class="stat-lbl">Sellers</span>
        </div>
        <div class="stat-separator"></div>
        <div class="stat-cell">
          <span class="stat-num text-purple">{{ creatorCount() }}</span>
          <span class="stat-lbl">Creators</span>
        </div>
        <div class="stat-separator"></div>
        <div class="stat-cell">
          <span class="stat-num text-pink">{{ influencerCount() }}</span>
          <span class="stat-lbl">Influencers</span>
        </div>
        <div class="stat-separator"></div>
        <div class="stat-cell">
          <span class="stat-num text-slate">{{ customerCount() }}</span>
          <span class="stat-lbl">Customers</span>
        </div>
      </div>

      <!-- Graph Filters Toolbar -->
      <app-filter-bar
        [hasActiveFilters]="!!filterPivotRef() || !!filterRole() || !!filterRelation() || filterDepth() !== 2 || !!filterStatus()"
        (reset)="resetFilters()"
      >
        <div filters class="network-filters-row">
          <div class="filter-item">
            <label class="filter-lbl">Pivot Center:</label>
            @if (isPlatformAdmin()) {
              <input
                type="text"
                class="form-control font-mono filter-input-sm"
                placeholder="e.g. PTY-PLATFORM-001 (or blank for ecosystem)"
                [ngModel]="filterPivotRef()"
                (ngModelChange)="onPivotChange($event)"
              />
            } @else {
              <div class="locked-pivot-badge" title="Network visualization is scoped to your organization and direct partners">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="lock-icon-sm">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <span class="font-mono">{{ filterPivotRef() }}</span>
                <span class="scope-tag">Direct Network</span>
              </div>
            }
          </div>

          <div class="filter-item">
            <label class="filter-lbl">Role:</label>
            <select
              class="form-control form-select filter-select-sm"
              [ngModel]="filterRole()"
              (ngModelChange)="onRoleFilterChange($event)"
            >
              <option value="">All Roles</option>
              <option value="PLATFORM">PLATFORM</option>
              <option value="PARTNER">PARTNER</option>
              <option value="SELLER">SELLER</option>
              <option value="CREATOR">CREATOR</option>
              <option value="INFLUENCER">INFLUENCER</option>
              <option value="CUSTOMER">CUSTOMER</option>
            </select>
          </div>

          <div class="filter-item">
            <label class="filter-lbl">Link Type:</label>
            <select
              class="form-control form-select filter-select-sm"
              [ngModel]="filterRelation()"
              (ngModelChange)="onRelationFilterChange($event)"
            >
              <option value="">All Linkages</option>
              <option value="MANAGES">MANAGES</option>
              <option value="ONBOARDS">ONBOARDS</option>
              <option value="REPRESENTS">REPRESENTS</option>
              <option value="PARTNERS_WITH">PARTNERS_WITH</option>
              <option value="COLLABORATES_WITH">COLLABORATES_WITH</option>
              <option value="SUPPLIES">SUPPLIES</option>
              <option value="OWNS">OWNS</option>
              <option value="SUBSIDIARY_OF">SUBSIDIARY_OF</option>
            </select>
          </div>

          <div class="filter-item">
            <label class="filter-lbl">Direction:</label>
            <select
              class="form-control form-select filter-select-sm"
              [ngModel]="filterDirection()"
              (ngModelChange)="onDirectionChange($event)"
            >
              <option value="BOTH">Bi-Directional</option>
              <option value="OUTGOING">Outgoing Only</option>
              <option value="INCOMING">Incoming Only</option>
            </select>
          </div>

          <div class="filter-item">
            <label class="filter-lbl">Traversal Depth:</label>
            @if (isPlatformAdmin()) {
              <select
                class="form-control form-select filter-select-sm"
                [ngModel]="filterDepth()"
                (ngModelChange)="onDepthChange($event)"
              >
                <option [ngValue]="1">1 Hop (Direct Links)</option>
                <option [ngValue]="2">2 Hops (Default)</option>
                <option [ngValue]="3">3 Hops (Deep Network)</option>
                <option [ngValue]="4">4 Hops (Ecosystem)</option>
              </select>
            } @else {
              <div class="locked-depth-badge" title="Traversal is restricted to 1 Hop (Direct commercial and partner links)">
                <span>1 Hop (Direct Links Only)</span>
              </div>
            }
          </div>
        </div>
      </app-filter-bar>

      <!-- View Switcher & Topology Canvas -->
      <div class="graph-canvas-container surface-card">
        <!-- Canvas Top Bar -->
        <div class="canvas-header-bar">
          <div class="canvas-title-group">
            <span class="canvas-title">Ecosystem Topology Graph</span>
            @if (filterPivotRef()) {
              <span class="pivot-badge">Pivot: {{ filterPivotRef() }}</span>
            }
          </div>
          <div class="canvas-controls">
            <button
              type="button"
              class="view-toggle-btn"
              [class.active]="viewMode() === 'GRAPH'"
              (click)="viewMode.set('GRAPH')"
            >
              Visual Graph
            </button>
            <button
              type="button"
              class="view-toggle-btn"
              [class.active]="viewMode() === 'LIST'"
              (click)="viewMode.set('LIST')"
            >
              Linkage Matrix
            </button>
          </div>
        </div>

        @if (loading()) {
          <div class="canvas-loading">
            <div class="spinner"></div>
            <p>Traversing party relations & assembling topology...</p>
          </div>
        } @else if (nodes().length === 0) {
          <div class="canvas-empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="empty-icon">
              <circle cx="12" cy="12" r="10"/>
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
            </svg>
            <h4>No Network Topology Found</h4>
            <p>No parties match current filters. Try resetting filters or quick-onboarding a party.</p>
            <button type="button" class="btn btn-primary btn-sm" (click)="resetFilters()">Reset Filters</button>
          </div>
        } @else if (viewMode() === 'GRAPH') {
          <!-- Interactive SVG Topology Graph -->
          <div class="svg-viewport-wrapper">
            <svg
              class="network-svg"
              [attr.viewBox]="svgViewBox()"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <!-- Arrow Markers for directed links -->
                <marker
                  id="arrow-default"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#6366f1" />
                </marker>
                <marker
                  id="arrow-manages"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#3b82f6" />
                </marker>
                <marker
                  id="arrow-onboards"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#10b981" />
                </marker>
                <marker
                  id="arrow-represents"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#8b5cf6" />
                </marker>
                <marker
                  id="arrow-supplies"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f59e0b" />
                </marker>
              </defs>

              <!-- Edges (Links) -->
              <g class="edges-group">
                @for (edgeLayout of layoutEdges(); track edgeLayout.edge.referenceId) {
                  <g class="edge-item">
                    <path
                      [attr.d]="edgeLayout.pathD"
                      class="edge-path"
                      [ngClass]="getEdgeClass(edgeLayout.edge.relationCode)"
                      [attr.marker-end]="getMarkerId(edgeLayout.edge.relationCode)"
                    />
                    <!-- Edge Midpoint Label -->
                    <g [attr.transform]="'translate(' + edgeLayout.midX + ',' + edgeLayout.midY + ')'" class="edge-label-g">
                      <rect
                        x="-45"
                        y="-10"
                        width="90"
                        height="20"
                        rx="4"
                        class="edge-label-bg"
                      />
                      <text
                        x="0"
                        y="4"
                        text-anchor="middle"
                        class="edge-label-text"
                      >
                        {{ edgeLayout.edge.relationCode }}
                      </text>
                    </g>
                  </g>
                }
              </g>

              <!-- Nodes (Party Cards) -->
              <g class="nodes-group">
                @for (nodePos of layoutNodes(); track nodePos.node.referenceId) {
                  <g
                    class="node-card-g"
                    [class.node-selected]="selectedPartyRef() === nodePos.node.referenceId"
                    [attr.transform]="'translate(' + (nodePos.x - 90) + ',' + (nodePos.y - 45) + ')'"
                    (click)="inspectPartyNode(nodePos.node)"
                  >
                    <!-- Background Card -->
                    <rect
                      x="0"
                      y="0"
                      width="180"
                      height="90"
                      rx="10"
                      class="node-card-rect"
                      [style.stroke]="getRoleColor(nodePos.node.primaryRole)"
                    />

                    <!-- Role Color Accent Strip -->
                    <rect
                      x="0"
                      y="0"
                      width="180"
                      height="5"
                      rx="2"
                      [style.fill]="getRoleColor(nodePos.node.primaryRole)"
                    />

                    <!-- Node Title & Badges -->
                    <text x="14" y="26" class="node-title-text font-bold">
                      {{ truncateText(nodePos.node.displayName, 18) }}
                    </text>
                    <text x="14" y="42" class="node-ref-text font-mono">
                      {{ nodePos.node.referenceId }}
                    </text>

                    <!-- Role Badge Text -->
                    <rect
                      x="14"
                      y="52"
                      width="75"
                      height="18"
                      rx="4"
                      [style.fill]="getRoleBg(nodePos.node.primaryRole)"
                      [style.stroke]="getRoleColor(nodePos.node.primaryRole)"
                      stroke-width="1"
                    />
                    <text
                      x="51"
                      y="65"
                      text-anchor="middle"
                      class="node-badge-text font-bold"
                      [style.fill]="getRoleColor(nodePos.node.primaryRole)"
                    >
                      {{ nodePos.node.primaryRole }}
                    </text>

                    <!-- Type Tag (ENTITY / PERSON) -->
                    <text x="100" y="65" class="node-type-text font-mono">
                      {{ nodePos.node.typeCode }}
                    </text>

                    <!-- Linkage Counters Indicator -->
                    <g transform="translate(142, 50)" class="link-counter-indicator" title="Total relationships">
                      <circle cx="12" cy="11" r="10" class="counter-circle" />
                      <text x="12" y="15" text-anchor="middle" class="counter-text font-bold">
                        {{ nodePos.node.incomingRelationCount + nodePos.node.outgoingRelationCount }}
                      </text>
                    </g>
                  </g>
                }
              </g>
            </svg>
          </div>

          <!-- Color Legend Bar -->
          <div class="network-legend-bar">
            <span class="legend-title">Party Business Roles:</span>
            <div class="legend-item"><span class="legend-dot bg-platform"></span> PLATFORM</div>
            <div class="legend-item"><span class="legend-dot bg-partner"></span> PARTNER</div>
            <div class="legend-item"><span class="legend-dot bg-seller"></span> SELLER</div>
            <div class="legend-item"><span class="legend-dot bg-creator"></span> CREATOR</div>
            <div class="legend-item"><span class="legend-dot bg-influencer"></span> INFLUENCER</div>
            <div class="legend-item"><span class="legend-dot bg-customer"></span> CUSTOMER</div>
            <span class="legend-hint">&bull; Click any party node to inspect users & linkages</span>
          </div>
        } @else {
          <!-- Tabular Linkage Matrix View -->
          <div class="matrix-table-wrapper">
            <table class="matrix-table">
              <thead>
                <tr>
                  <th>Source Party</th>
                  <th>Source Role</th>
                  <th>Semantics</th>
                  <th>Target Party</th>
                  <th>Target Role</th>
                  <th>Status</th>
                  <th>Effective Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (edge of edges(); track edge.referenceId) {
                  <tr>
                    <td>
                      <button type="button" class="btn-link font-mono" (click)="openDetailByRef(edge.fromPartyReferenceId)">
                        {{ edge.fromPartyName || edge.fromPartyReferenceId }}
                      </button>
                    </td>
                    <td>
                      <span class="role-pill" [style.color]="getRoleColor(edge.fromRoleCode)">
                        {{ edge.fromRoleCode }}
                      </span>
                    </td>
                    <td>
                      <span class="relation-tag">{{ edge.relationCode }}</span>
                    </td>
                    <td>
                      <button type="button" class="btn-link font-mono" (click)="openDetailByRef(edge.toPartyReferenceId)">
                        {{ edge.toPartyName || edge.toPartyReferenceId }}
                      </button>
                    </td>
                    <td>
                      <span class="role-pill" [style.color]="getRoleColor(edge.toRoleCode)">
                        {{ edge.toRoleCode }}
                      </span>
                    </td>
                    <td>
                      <app-status-badge [status]="edge.statusCode"></app-status-badge>
                    </td>
                    <td class="font-mono text-muted text-xs">
                      {{ edge.effectiveFrom | date:'shortDate' }}
                    </td>
                    <td>
                      <button
                        type="button"
                        class="btn-action-icon"
                        (click)="setPivotParty(edge.fromPartyReferenceId)"
                        title="Set as Pivot"
                      >
                        Center
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Party Detail Slide-out Drawer -->
      <app-drawer
        [isOpen]="detailDrawerOpen()"
        (close)="detailDrawerOpen.set(false)"
        [title]="selectedPartyDetail()?.party?.displayName || 'Party Inspector'"
        width="540px"
      >
        @if (detailLoading()) {
          <div class="drawer-loading">
            <div class="spinner"></div>
            <p>Loading party detail & linkages...</p>
          </div>
        } @else if (selectedPartyDetail()) {
          <div class="drawer-party-content">
            <!-- Header Summary Box -->
            <div class="party-summary-box">
              <div class="summary-top">
                <span class="party-ref font-mono">{{ selectedPartyDetail()?.party?.referenceId }}</span>
                <app-status-badge [status]="selectedPartyDetail()?.party?.statusCode || 'ACTIVE'"></app-status-badge>
              </div>
              <h4 class="party-name">{{ selectedPartyDetail()?.party?.displayName }}</h4>
              <p class="party-legal-name text-muted">{{ selectedPartyDetail()?.party?.legalName }}</p>

              <div class="summary-meta-chips">
                <span class="chip-item">Type: {{ selectedPartyDetail()?.party?.typeCode }}</span>
                <span class="chip-item">KYC: {{ selectedPartyDetail()?.party?.kycStatus }}</span>
                <span class="chip-item">Workflow: {{ selectedPartyDetail()?.party?.workflowStep }}</span>
              </div>
            </div>

            <!-- Assigned Business Roles -->
            <div class="drawer-section">
              <h5 class="section-heading">Assigned Business Roles</h5>
              <div class="roles-chips-list">
                @for (role of selectedPartyDetail()?.roles || []; track role.roleCode) {
                  <div class="role-tag-chip" [style.border-color]="getRoleColor(role.roleCode)">
                    <span class="role-chip-indicator" [style.background]="getRoleColor(role.roleCode)"></span>
                    <span class="role-chip-title">{{ role.roleCode }}</span>
                    <app-status-badge [status]="role.statusCode" class="scale-xs"></app-status-badge>
                  </div>
                }
              </div>
            </div>

            <!-- Associated IAM Users -->
            <div class="drawer-section">
              <h5 class="section-heading">
                Associated IAM Accounts ({{ selectedPartyDetail()?.users?.length || 0 }})
              </h5>
              @if ((selectedPartyDetail()?.users?.length || 0) === 0) {
                <p class="empty-text">No IAM users directly affiliated with this party.</p>
              } @else {
                <div class="users-list">
                  @for (user of selectedPartyDetail()?.users || []; track user.referenceId) {
                    <div class="user-row-card">
                      <div class="user-avatar-sm">{{ getInitials(user.userReferenceId) }}</div>
                      <div class="user-meta-info">
                        <span class="user-ref-txt font-mono">{{ user.userReferenceId }}</span>
                        <span class="user-relation-badge">{{ user.relationCode }}</span>
                      </div>
                      <app-status-badge [status]="user.statusCode" class="scale-xs"></app-status-badge>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Outgoing Relationships -->
            <div class="drawer-section">
              <h5 class="section-heading">
                Outgoing Commercial Linkages ({{ selectedPartyDetail()?.outgoingRelations?.length || 0 }})
              </h5>
              @if ((selectedPartyDetail()?.outgoingRelations?.length || 0) === 0) {
                <p class="empty-text">No outgoing relationships initiated by this party.</p>
              } @else {
                <div class="relations-stack">
                  @for (rel of selectedPartyDetail()?.outgoingRelations || []; track rel.referenceId) {
                    <div class="rel-row-card">
                      <div class="rel-badge-col">
                        <span class="rel-type-pill">{{ rel.relationCode }}</span>
                        <span class="rel-arrow-symbol">&rarr;</span>
                      </div>
                      <div class="rel-target-col">
                        <button type="button" class="target-name font-bold" (click)="openDetailByRef(rel.toPartyReferenceId)">
                          {{ rel.toPartyName || rel.toPartyReferenceId }}
                        </button>
                        <span class="target-role text-muted font-mono">Role: {{ rel.toRoleCode }}</span>
                      </div>
                      <app-status-badge [status]="rel.statusCode" class="scale-xs"></app-status-badge>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Incoming Relationships -->
            <div class="drawer-section">
              <h5 class="section-heading">
                Incoming Linkages ({{ selectedPartyDetail()?.incomingRelations?.length || 0 }})
              </h5>
              @if ((selectedPartyDetail()?.incomingRelations?.length || 0) === 0) {
                <p class="empty-text">No other parties link to this party.</p>
              } @else {
                <div class="relations-stack">
                  @for (rel of selectedPartyDetail()?.incomingRelations || []; track rel.referenceId) {
                    <div class="rel-row-card">
                      <div class="rel-badge-col">
                        <span class="rel-type-pill">{{ rel.relationCode }}</span>
                        <span class="rel-arrow-symbol">&larr;</span>
                      </div>
                      <div class="rel-target-col">
                        <button type="button" class="target-name font-bold" (click)="openDetailByRef(rel.fromPartyReferenceId)">
                          {{ rel.fromPartyName || rel.fromPartyReferenceId }}
                        </button>
                        <span class="target-role text-muted font-mono">Source Role: {{ rel.fromRoleCode }}</span>
                      </div>
                      <app-status-badge [status]="rel.statusCode" class="scale-xs"></app-status-badge>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        }

        <div footer class="drawer-actions">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            (click)="setPivotParty(selectedPartyRef() || '')"
          >
            Pivot Graph Center
          </button>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            (click)="openAddRelationFromSelected()"
          >
            + Add Linkage
          </button>
        </div>
      </app-drawer>

      <!-- Establish Relationship Modal with Real-Time Validation -->
      <app-modal
        [isOpen]="createRelationModalOpen()"
        title="Establish Inter-Party Relationship"
        maxWidth="560px"
        (close)="createRelationModalOpen.set(false)"
      >
        <div class="modal-body-container">
          <p class="modal-instruction">
            Create a directional, role-aware association between two platform participants. Evaluated against business rules.
          </p>

          <div class="form-row-2col">
            <div class="form-group">
              <label class="form-label">Source Party Reference ID <span class="required">*</span></label>
              <input
                type="text"
                class="form-control font-mono"
                placeholder="e.g. PTY-PLATFORM-001"
                [(ngModel)]="newFromRef"
                [readonly]="!isPlatformAdmin() && !!userPartyRef()"
                (ngModelChange)="onRelationFormChange()"
              />
            </div>
            <div class="form-group">
              <label class="form-label">Source Role <span class="required">*</span></label>
              <select
                class="form-control form-select"
                [(ngModel)]="newFromRole"
                (ngModelChange)="onRelationFormChange()"
              >
                <option value="PLATFORM">PLATFORM</option>
                <option value="PARTNER">PARTNER</option>
                <option value="SELLER">SELLER</option>
                <option value="CREATOR">CREATOR</option>
                <option value="INFLUENCER">INFLUENCER</option>
                <option value="CUSTOMER">CUSTOMER</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Relationship Semantics <span class="required">*</span></label>
            <select
              class="form-control form-select"
              [(ngModel)]="newRelationCode"
              (ngModelChange)="onRelationFormChange()"
            >
              <option value="MANAGES">MANAGES &mdash; Agency / Management authority</option>
              <option value="ONBOARDS">ONBOARDS &mdash; Platform ecosystem onboarding</option>
              <option value="REPRESENTS">REPRESENTS &mdash; Representation / Exclusive agency</option>
              <option value="PARTNERS_WITH">PARTNERS_WITH &mdash; Strategic commercial alliance</option>
              <option value="COLLABORATES_WITH">COLLABORATES_WITH &mdash; Creator / Influencer co-op</option>
              <option value="SUPPLIES">SUPPLIES &mdash; Product / Inventory merchant supply</option>
              <option value="OWNS">OWNS &mdash; Corporate subsidiary ownership</option>
              <option value="SUBSIDIARY_OF">SUBSIDIARY_OF &mdash; Branch entity</option>
            </select>
          </div>

          <div class="form-row-2col">
            <div class="form-group">
              <label class="form-label">Target Party Reference ID <span class="required">*</span></label>
              <input
                type="text"
                class="form-control font-mono"
                placeholder="e.g. PTY-SELLER-001"
                [(ngModel)]="newToRef"
                (ngModelChange)="onRelationFormChange()"
              />
            </div>
            <div class="form-group">
              <label class="form-label">Target Role <span class="required">*</span></label>
              <select
                class="form-control form-select"
                [(ngModel)]="newToRole"
                (ngModelChange)="onRelationFormChange()"
              >
                <option value="PLATFORM">PLATFORM</option>
                <option value="PARTNER">PARTNER</option>
                <option value="SELLER">SELLER</option>
                <option value="CREATOR">CREATOR</option>
                <option value="INFLUENCER">INFLUENCER</option>
                <option value="CUSTOMER">CUSTOMER</option>
              </select>
            </div>
          </div>

          <!-- Pre-Flight Business Validation Status Box -->
          <div class="validation-status-box" [ngClass]="validationClass()">
            <div class="val-header">
              <span class="val-header-title">Pre-Flight Business Validation:</span>
              <button
                type="button"
                class="btn-val-run"
                [disabled]="!newFromRef || !newToRef || validating()"
                (click)="runValidationCheck()"
              >
                {{ validating() ? 'Evaluating...' : 'Run Dry-Run' }}
              </button>
            </div>
            @if (validationFeedback()) {
              <div class="val-feedback-msg">{{ validationFeedback() }}</div>
            }
          </div>
        </div>

        <div footer class="modal-footer-btns">
          <button type="button" class="btn btn-secondary" (click)="createRelationModalOpen.set(false)">Cancel</button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="submitting() || !newFromRef || !newToRef"
            (click)="commitRelationship()"
          >
            {{ submitting() ? 'Establishing...' : 'Commit Relationship' }}
          </button>
        </div>
      </app-modal>

      <!-- Quick Onboard Party Modal -->
      <app-modal
        [isOpen]="onboardModalOpen()"
        title="Quick Onboard Platform Party"
        maxWidth="540px"
        (close)="onboardModalOpen.set(false)"
      >
        <div class="modal-body-container">
          <p class="modal-instruction">
            Register a new participant into the platform network with immediate business role, IAM owner link, and platform relationship.
          </p>

          <div class="form-group">
            <label class="form-label">Party Legal / Display Name <span class="required">*</span></label>
            <input
              type="text"
              class="form-control"
              placeholder="e.g. Apex Media Agency LLC or Sarah Miller"
              [(ngModel)]="onboardName"
            />
          </div>

          <div class="form-row-2col">
            <div class="form-group">
              <label class="form-label">Party Type <span class="required">*</span></label>
              <select class="form-control form-select" [(ngModel)]="onboardType">
                <option value="ENTITY">ENTITY (Corporation, LLC, Studio)</option>
                <option value="PERSON">PERSON (Individual, Creator, Customer)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Business Role <span class="required">*</span></label>
              <select class="form-control form-select" [(ngModel)]="onboardRole">
                <option value="PARTNER">PARTNER</option>
                <option value="SELLER">SELLER</option>
                <option value="CREATOR">CREATOR</option>
                <option value="INFLUENCER">INFLUENCER</option>
                <option value="CUSTOMER">CUSTOMER</option>
              </select>
            </div>
          </div>

          <div class="form-row-2col">
            <div class="form-group">
              <label class="form-label">Platform Linkage</label>
              <select class="form-control form-select" [(ngModel)]="onboardPlatformRel">
                <option value="ONBOARDS">ONBOARDS &mdash; Platform Participant</option>
                <option value="MANAGES">MANAGES &mdash; Direct Platform Managed</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Parent Partner Ref ID (Optional)</label>
              <input
                type="text"
                class="form-control font-mono"
                placeholder="e.g. PTY-PARTNER-001"
                [(ngModel)]="onboardParentPartner"
                [readonly]="!isPlatformAdmin() && !!userPartyRef()"
              />
            </div>
          </div>

          <div class="form-row-2col">
            <div class="form-group">
              <label class="form-label">Contact Email</label>
              <input
                type="email"
                class="form-control"
                placeholder="contact@entity.com"
                [(ngModel)]="onboardEmail"
              />
            </div>
            <div class="form-group">
              <label class="form-label">Admin User Reference (Optional)</label>
              <input
                type="text"
                class="form-control font-mono"
                placeholder="e.g. USR202609000000000000000001"
                [(ngModel)]="onboardUserRef"
              />
            </div>
          </div>
        </div>

        <div footer class="modal-footer-btns">
          <button type="button" class="btn btn-secondary" (click)="onboardModalOpen.set(false)">Cancel</button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="onboarding() || !onboardName"
            (click)="commitOnboard()"
          >
            {{ onboarding() ? 'Onboarding...' : 'Complete Onboarding' }}
          </button>
        </div>
      </app-modal>
    </div>
  `,
  styles: [`
    .party-network-page {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
      max-width: 1720px;
      margin: 0 auto;
    }

    .header-actions-group {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .btn-icon-svg {
      width: 15px;
      height: 15px;
      margin-right: 6px;
    }

    /* Stats Ribbon */
    .network-stats-ribbon {
      display: flex;
      align-items: center;
      justify-content: space-around;
      padding: var(--space-3) var(--space-6);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      overflow-x: auto;
    }

    .stat-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 90px;
    }

    .stat-num {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
      line-height: 1.1;
    }

    .stat-lbl {
      font-size: 11px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .stat-separator {
      width: 1px;
      height: 32px;
      background: var(--border-subtle);
    }

    .text-primary { color: #3b82f6; }
    .text-indigo { color: #6366f1; }
    .text-emerald { color: #10b981; }
    .text-amber { color: #f59e0b; }
    .text-purple { color: #8b5cf6; }
    .text-pink { color: #ec4899; }
    .text-slate { color: #64748b; }

    /* Filters Toolbar */
    .network-filters-row {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      flex-wrap: wrap;
      width: 100%;
    }

    .filter-item {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .filter-lbl {
      font-size: var(--font-size-xs);
      font-weight: 600;
      color: var(--text-secondary);
      white-space: nowrap;
    }

    .filter-input-sm {
      height: 34px;
      min-width: 220px;
      font-size: var(--font-size-xs);
    }

    .filter-select-sm {
      height: 34px;
      min-width: 140px;
      font-size: var(--font-size-xs);
    }

    .locked-pivot-badge, .locked-depth-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 34px;
      padding: 0 var(--space-3);
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      font-size: var(--font-size-xs);
      color: var(--text-primary);
    }

    .lock-icon-sm {
      width: 14px;
      height: 14px;
      color: var(--color-primary);
      flex-shrink: 0;
    }

    .scope-tag {
      font-size: 10px;
      font-weight: 700;
      color: #10b981;
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.25);
      border-radius: var(--radius-sm);
      padding: 1px 6px;
    }

    /* Graph Canvas Container */
    .graph-canvas-container {
      border-radius: var(--radius-2xl);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-height: 640px;
    }

    .canvas-header-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-4) var(--space-6);
      border-bottom: 1px solid var(--border-subtle);
      background: var(--bg-surface-elevated);
    }

    .canvas-title-group {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .canvas-title {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .pivot-badge {
      font-size: 11px;
      font-family: monospace;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      background: var(--color-primary-light);
      color: var(--color-primary);
      border: 1px solid var(--color-primary-border);
    }

    .canvas-controls {
      display: flex;
      gap: 4px;
      background: var(--bg-inset);
      padding: 2px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
    }

    .view-toggle-btn {
      background: none;
      border: none;
      padding: 4px 12px;
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      border-radius: var(--radius-sm);
      cursor: pointer;
      font-weight: 500;

      &.active {
        background: var(--bg-surface);
        color: var(--color-primary);
        font-weight: 600;
        box-shadow: var(--shadow-sm);
      }
    }

    /* SVG Viewport */
    .svg-viewport-wrapper {
      position: relative;
      width: 100%;
      min-height: 560px;
      background: radial-gradient(circle, rgba(99, 102, 241, 0.05) 1px, transparent 1px);
      background-size: 24px 24px;
      overflow: auto;
    }

    .network-svg {
      width: 100%;
      height: 600px;
      display: block;
    }

    /* SVG Elements */
    .edge-path {
      fill: none;
      stroke: #6366f1;
      stroke-width: 2px;
      stroke-opacity: 0.65;
      transition: stroke-width 150ms ease, stroke-opacity 150ms ease;

      &:hover {
        stroke-width: 3.5px;
        stroke-opacity: 1;
      }

      &.edge-manages { stroke: #4f46e5; }
      &.edge-onboards { stroke: #10b981; }
      &.edge-represents { stroke: #8b5cf6; }
      &.edge-supplies { stroke: #f59e0b; }
      &.edge-collaborates { stroke: #ec4899; }
    }

    .edge-label-bg {
      fill: var(--bg-surface);
      stroke: var(--border-subtle);
      stroke-width: 1px;
    }

    .edge-label-text {
      font-size: 9px;
      font-family: monospace;
      font-weight: 700;
      fill: var(--text-secondary);
    }

    /* Node Cards */
    .node-card-g {
      cursor: pointer;
      transition: transform 200ms ease;

      &:hover {
        filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.15));
      }

      &.node-selected .node-card-rect {
        stroke-width: 3px !important;
        filter: drop-shadow(0 0 8px rgba(59, 130, 246, 0.5));
      }
    }

    .node-card-rect {
      fill: var(--bg-surface);
      stroke-width: 1.5px;
      transition: all 180ms ease;
    }

    .node-title-text {
      font-size: 12px;
      fill: var(--text-primary);
    }

    .node-ref-text {
      font-size: 9px;
      fill: var(--text-muted);
    }

    .node-badge-text {
      font-size: 9px;
    }

    .node-type-text {
      font-size: 9px;
      fill: var(--text-muted);
    }

    .counter-circle {
      fill: var(--bg-inset);
      stroke: var(--border-subtle);
      stroke-width: 1px;
    }

    .counter-text {
      font-size: 10px;
      fill: var(--text-secondary);
    }

    /* Legend Bar */
    .network-legend-bar {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      padding: var(--space-3) var(--space-6);
      border-top: 1px solid var(--border-subtle);
      background: var(--bg-surface-elevated);
      font-size: 11px;
      color: var(--text-secondary);
      flex-wrap: wrap;
    }

    .legend-title {
      font-weight: 600;
      color: var(--text-primary);
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .legend-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
    }

    .bg-platform { background: #3b82f6; }
    .bg-partner { background: #10b981; }
    .bg-seller { background: #f59e0b; }
    .bg-creator { background: #8b5cf6; }
    .bg-influencer { background: #ec4899; }
    .bg-customer { background: #64748b; }

    .legend-hint {
      margin-left: auto;
      color: var(--text-muted);
      font-style: italic;
    }

    /* Matrix Table View */
    .matrix-table-wrapper {
      padding: var(--space-4);
      overflow-x: auto;
    }

    .matrix-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-size-sm);

      th, td {
        padding: var(--space-3) var(--space-4);
        text-align: left;
        border-bottom: 1px solid var(--border-subtle);
      }

      th {
        font-size: 11px;
        text-transform: uppercase;
        color: var(--text-muted);
        letter-spacing: 0.05em;
        background: var(--bg-surface-elevated);
      }
    }

    .btn-link {
      background: none;
      border: none;
      color: var(--color-primary);
      cursor: pointer;
      padding: 0;
      font-weight: 600;

      &:hover {
        text-decoration: underline;
      }
    }

    .role-pill {
      font-weight: 700;
      font-size: 11px;
    }

    .relation-tag {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: var(--radius-sm);
      background: rgba(99, 102, 241, 0.12);
      color: #6366f1;
      border: 1px solid rgba(99, 102, 241, 0.25);
    }

    .btn-action-icon {
      background: none;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      font-size: 11px;
      padding: 2px 8px;
      cursor: pointer;
      color: var(--text-secondary);

      &:hover {
        background: var(--color-primary-light);
        color: var(--color-primary);
      }
    }

    /* Loading & Empty States */
    .canvas-loading, .canvas-empty {
      padding: var(--space-12);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      min-height: 480px;
    }

    .empty-icon {
      width: 52px;
      height: 52px;
      color: var(--text-muted);
      margin-bottom: var(--space-3);
    }

    .spinner {
      width: 36px;
      height: 36px;
      border: 3px solid var(--border-subtle);
      border-top-color: var(--color-primary);
      border-radius: 50%;
      margin-bottom: var(--space-3);
      animation: spin 1s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    /* Drawer Styles */
    .drawer-party-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .party-summary-box {
      padding: var(--space-4);
      border-radius: var(--radius-lg);
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
    }

    .summary-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: var(--space-1);
    }

    .party-ref {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
    }

    .party-name {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0 0 2px 0;
    }

    .party-legal-name {
      font-size: var(--font-size-xs);
      margin: 0 0 var(--space-3) 0;
    }

    .summary-meta-chips {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .chip-item {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      background: var(--bg-inset);
      color: var(--text-secondary);
      border: 1px solid var(--border-subtle);
    }

    .drawer-section {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .section-heading {
      font-size: var(--font-size-xs);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      margin: 0;
    }

    .roles-chips-list {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .role-tag-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: var(--radius-md);
      background: var(--bg-surface-elevated);
      border: 1px solid;
    }

    .role-chip-indicator {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .role-chip-title {
      font-size: var(--font-size-xs);
      font-weight: 700;
    }

    .scale-xs {
      transform: scale(0.85);
      transform-origin: right center;
    }

    .users-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .user-row-card {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: 8px 12px;
      border-radius: var(--radius-md);
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
    }

    .user-avatar-sm {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: #3b82f6;
      color: #fff;
      font-size: 10px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .user-meta-info {
      flex: 1;
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .user-ref-txt {
      font-size: 11px;
      color: var(--text-primary);
    }

    .user-relation-badge {
      font-size: 9px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: var(--radius-xs);
      background: rgba(16, 185, 129, 0.15);
      color: #10b981;
    }

    .relations-stack {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .rel-row-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: 8px 12px;
      border-radius: var(--radius-md);
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
    }

    .rel-badge-col {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .rel-type-pill {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: var(--radius-sm);
      background: rgba(99, 102, 241, 0.12);
      color: #6366f1;
    }

    .rel-arrow-symbol {
      font-size: 13px;
      color: var(--text-muted);
    }

    .rel-target-col {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .target-name {
      background: none;
      border: none;
      text-align: left;
      padding: 0;
      font-size: var(--font-size-xs);
      color: var(--text-primary);
      cursor: pointer;

      &:hover { color: var(--color-primary); }
    }

    .target-role {
      font-size: 10px;
    }

    .empty-text {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      margin: 0;
    }

    .drawer-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    /* Modal Styles */
    .modal-body-container {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .modal-instruction {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 0;
    }

    .form-row-2col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-3);
    }

    .validation-status-box {
      padding: var(--space-3);
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface-elevated);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);

      &.val-valid {
        border-color: rgba(16, 185, 129, 0.4);
        background: rgba(16, 185, 129, 0.08);
        .val-feedback-msg { color: #10b981; }
      }

      &.val-invalid {
        border-color: rgba(239, 68, 68, 0.4);
        background: rgba(239, 68, 68, 0.08);
        .val-feedback-msg { color: #ef4444; }
      }
    }

    .val-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .val-header-title {
      font-size: var(--font-size-xs);
      font-weight: 600;
      color: var(--text-primary);
    }

    .btn-val-run {
      background: none;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      font-size: 11px;
      padding: 2px 8px;
      color: var(--color-primary);
      cursor: pointer;

      &:hover { background: var(--color-primary-light); }
    }

    .val-feedback-msg {
      font-size: var(--font-size-xs);
      line-height: 1.4;
    }

    .modal-footer-btns {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
    }
  `]
})
export class PartyNetworkComponent implements OnInit {
  private readonly partyService = inject(PartyService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);

  // Role scoping signals
  readonly isPlatformAdmin = computed(() => this.partyService.isPlatformAdmin());
  readonly userPartyRef = signal<string | null>(null);

  // Data signals
  readonly nodes = signal<NetworkNode[]>([]);
  readonly edges = signal<NetworkEdge[]>([]);
  readonly loading = signal<boolean>(false);
  readonly viewMode = signal<'GRAPH' | 'LIST'>('GRAPH');

  // Filters
  readonly filterPivotRef = signal<string>('');
  readonly filterRole = signal<string>('');
  readonly filterRelation = signal<string>('');
  readonly filterDirection = signal<'BOTH' | 'OUTGOING' | 'INCOMING'>('BOTH');
  readonly filterDepth = signal<number>(2);
  readonly filterStatus = signal<string>('ACTIVE');

  // Drawer
  readonly detailDrawerOpen = signal<boolean>(false);
  readonly detailLoading = signal<boolean>(false);
  readonly selectedPartyRef = signal<string | null>(null);
  readonly selectedPartyDetail = signal<PartyNetworkDetailResponse | null>(null);

  // Modals
  readonly createRelationModalOpen = signal<boolean>(false);
  readonly onboardModalOpen = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly onboarding = signal<boolean>(false);
  readonly validating = signal<boolean>(false);

  // Establish Relation form model
  newFromRef = '';
  newFromRole = 'PARTNER';
  newRelationCode = 'REPRESENTS';
  newToRef = '';
  newToRole = 'SELLER';
  validationFeedback = signal<string | null>(null);
  isValidRelation = signal<boolean | null>(null);

  // Quick Onboard form model
  onboardName = '';
  onboardType: PartyType = 'ENTITY';
  onboardRole: PartyRoleType = 'SELLER';
  onboardPlatformRel = 'ONBOARDS';
  onboardParentPartner = '';
  onboardEmail = '';
  onboardUserRef = '';

  // Stats computed
  readonly partnerCount = computed(() => this.nodes().filter(n => n.primaryRole === 'PARTNER').length);
  readonly sellerCount = computed(() => this.nodes().filter(n => n.primaryRole === 'SELLER').length);
  readonly creatorCount = computed(() => this.nodes().filter(n => n.primaryRole === 'CREATOR').length);
  readonly influencerCount = computed(() => this.nodes().filter(n => n.primaryRole === 'INFLUENCER').length);
  readonly customerCount = computed(() => this.nodes().filter(n => n.primaryRole === 'CUSTOMER').length);

  ngOnInit(): void {
    this.partyService.getCurrentUserPartyReferenceId().subscribe(ref => {
      this.userPartyRef.set(ref);
      if (!this.isPlatformAdmin()) {
        if (ref) {
          this.filterPivotRef.set(ref);
        }
        this.filterDepth.set(1);
      }
      this.loadNetworkGraph();
    });
  }

  loadNetworkGraph(): void {
    this.loading.set(true);

    const isAdm = this.isPlatformAdmin();
    const userRef = this.userPartyRef() || this.partyService.currentUserPartyRef();
    const pivot = !isAdm ? (userRef || this.filterPivotRef().trim()) : (this.filterPivotRef().trim() || undefined);
    const depth = !isAdm ? 1 : this.filterDepth();

    const req: PartyNetworkSearchRequest = {
      partyReferenceId: pivot || undefined,
      roleCode: this.filterRole() || undefined,
      relationCode: this.filterRelation() || undefined,
      direction: this.filterDirection(),
      depth: depth,
      statusCode: this.filterStatus() || undefined
    };

    this.partyService.searchNetwork(req).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.data) {
          let nodes = res.data.nodes || [];
          let edges = res.data.edges || [];

          // Defense-in-depth: For non-admin, strictly ensure only direct linkages to pivot are displayed
          if (!isAdm && pivot) {
            edges = edges.filter(e => e.fromPartyReferenceId === pivot || e.toPartyReferenceId === pivot);
            const directSet = new Set<string>();
            directSet.add(pivot);
            edges.forEach(e => {
              directSet.add(e.fromPartyReferenceId);
              directSet.add(e.toPartyReferenceId);
            });
            nodes = nodes.filter(n => directSet.has(n.referenceId));
          }

          this.nodes.set(nodes);
          this.edges.set(edges);
        }
      },
      error: () => {
        this.loading.set(false);
        this.notification.error('Failed to load party network topology', 'Network Error');
      }
    });
  }

  // Layout Computation for Visual Graph
  readonly layoutNodes = computed<NodeLayoutPosition[]>(() => {
    const list = this.nodes();
    if (list.length === 0) return [];

    // Organize nodes by role tier
    const tiers: Record<string, NetworkNode[]> = {
      PLATFORM: [],
      PARTNER: [],
      SELLER: [],
      CREATOR: [],
      INFLUENCER: [],
      CUSTOMER: []
    };

    list.forEach(node => {
      const role = node.primaryRole || 'CUSTOMER';
      if (tiers[role]) {
        tiers[role].push(node);
      } else {
        tiers['CUSTOMER'].push(node);
      }
    });

    const positions: NodeLayoutPosition[] = [];
    const tierOrder = ['PLATFORM', 'PARTNER', 'SELLER', 'CREATOR', 'INFLUENCER', 'CUSTOMER'];
    const tierYMap: Record<string, number> = {
      PLATFORM: 70,
      PARTNER: 180,
      SELLER: 300,
      CREATOR: 390,
      INFLUENCER: 480,
      CUSTOMER: 560
    };

    const canvasWidth = 1200;

    tierOrder.forEach(role => {
      const group = tiers[role];
      if (group && group.length > 0) {
        const y = tierYMap[role] || 250;
        const count = group.length;
        const spacing = canvasWidth / (count + 1);

        group.forEach((node, idx) => {
          const x = spacing * (idx + 1);
          positions.push({ node, x, y });
        });
      }
    });

    return positions;
  });

  readonly layoutEdges = computed<EdgeLayoutPath[]>(() => {
    const edgeList = this.edges();
    const nodePositions = this.layoutNodes();
    const posMap = new Map<string, { x: number; y: number }>();

    nodePositions.forEach(p => {
      posMap.set(p.node.referenceId, { x: p.x, y: p.y });
    });

    const paths: EdgeLayoutPath[] = [];

    edgeList.forEach(edge => {
      const fromPos = posMap.get(edge.fromPartyReferenceId);
      const toPos = posMap.get(edge.toPartyReferenceId);

      if (fromPos && toPos) {
        const dx = toPos.x - fromPos.x;
        const dy = toPos.y - fromPos.y;

        // Curved bezier path
        const curvature = Math.abs(dx) > 100 ? 40 : 20;
        const cx1 = fromPos.x + dx * 0.25;
        const cy1 = fromPos.y + dy * 0.25 + curvature;
        const cx2 = fromPos.x + dx * 0.75;
        const cy2 = fromPos.y + dy * 0.75 + curvature;

        const pathD = `M ${fromPos.x} ${fromPos.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${toPos.x} ${toPos.y}`;
        const midX = (fromPos.x + toPos.x) / 2;
        const midY = (fromPos.y + toPos.y) / 2 + curvature * 0.75;

        paths.push({
          edge,
          pathD,
          midX,
          midY,
          label: edge.relationCode
        });
      }
    });

    return paths;
  });

  readonly svgViewBox = computed<string>(() => {
    return '0 0 1200 640';
  });

  // Filter actions
  onPivotChange(val: string): void {
    this.filterPivotRef.set(val);
    this.loadNetworkGraph();
  }

  onRoleFilterChange(val: string): void {
    this.filterRole.set(val);
    this.loadNetworkGraph();
  }

  onRelationFilterChange(val: string): void {
    this.filterRelation.set(val);
    this.loadNetworkGraph();
  }

  onDirectionChange(val: 'BOTH' | 'OUTGOING' | 'INCOMING'): void {
    this.filterDirection.set(val);
    this.loadNetworkGraph();
  }

  onDepthChange(val: number): void {
    this.filterDepth.set(val);
    this.loadNetworkGraph();
  }

  resetFilters(): void {
    if (this.isPlatformAdmin()) {
      this.filterPivotRef.set('');
      this.filterDepth.set(2);
    } else {
      const userRef = this.userPartyRef() || this.partyService.currentUserPartyRef() || '';
      this.filterPivotRef.set(userRef);
      this.filterDepth.set(1);
    }
    this.filterRole.set('');
    this.filterRelation.set('');
    this.filterDirection.set('BOTH');
    this.filterStatus.set('ACTIVE');
    this.loadNetworkGraph();
  }

  setPivotParty(refId: string): void {
    if (!this.isPlatformAdmin() && refId !== this.userPartyRef()) {
      this.notification.warning('You can only explore your own organization and direct linkages.');
      return;
    }
    this.filterPivotRef.set(refId);
    this.detailDrawerOpen.set(false);
    this.loadNetworkGraph();
    this.notification.info(`Topology graph centered on pivot party: ${refId}`);
  }

  // Inspection Drawer
  inspectPartyNode(node: NetworkNode): void {
    this.openDetailByRef(node.referenceId);
  }

  openDetailByRef(refId: string): void {
    this.selectedPartyRef.set(refId);
    this.detailDrawerOpen.set(true);
    this.detailLoading.set(true);

    this.partyService.getNetworkDetail(refId).subscribe({
      next: (res) => {
        this.detailLoading.set(false);
        this.selectedPartyDetail.set(res.data || null);
      },
      error: () => {
        this.detailLoading.set(false);
        this.notification.error('Failed to load party network details', 'Error');
      }
    });
  }

  // Modals
  openCreateRelationModal(): void {
    const userRef = this.userPartyRef() || this.partyService.currentUserPartyRef();
    if (!this.isPlatformAdmin() && userRef) {
      this.newFromRef = userRef;
    }
    this.validationFeedback.set(null);
    this.isValidRelation.set(null);
    this.createRelationModalOpen.set(true);
  }

  openAddRelationFromSelected(): void {
    if (this.selectedPartyRef()) {
      this.newFromRef = this.selectedPartyRef()!;
      const node = this.nodes().find(n => n.referenceId === this.selectedPartyRef());
      if (node) this.newFromRole = node.primaryRole;
    }
    this.detailDrawerOpen.set(false);
    this.openCreateRelationModal();
  }

  onRelationFormChange(): void {
    this.validationFeedback.set(null);
    this.isValidRelation.set(null);
  }

  runValidationCheck(): void {
    if (this.newFromRef.trim() === this.newToRef.trim()) {
      this.isValidRelation.set(false);
      this.validationFeedback.set('Self-relationships are prohibited by platform policy.');
      return;
    }

    this.validating.set(true);
    const req: ValidateNetworkRelationRequest = {
      fromPartyReferenceId: this.newFromRef.trim(),
      fromRoleCode: this.newFromRole,
      toPartyReferenceId: this.newToRef.trim(),
      toRoleCode: this.newToRole,
      relationCode: this.newRelationCode
    };

    this.partyService.validateNetworkRelation(req).subscribe({
      next: (res) => {
        this.validating.set(false);
        if (res.data?.valid) {
          this.isValidRelation.set(true);
          this.validationFeedback.set('Validation passed! Semantic relationship and roles are platform compliant.');
        } else {
          this.isValidRelation.set(false);
          this.validationFeedback.set(res.data?.issues || 'Validation failed for these roles.');
        }
      },
      error: (err) => {
        this.validating.set(false);
        this.isValidRelation.set(false);
        this.validationFeedback.set(err.error?.message || 'Validation request failed.');
      }
    });
  }

  validationClass(): string {
    if (this.isValidRelation() === true) return 'val-valid';
    if (this.isValidRelation() === false) return 'val-invalid';
    return '';
  }

  commitRelationship(): void {
    this.submitting.set(true);
    const req = {
      fromPartyReferenceId: this.newFromRef.trim(),
      fromRoleCode: this.newFromRole,
      toPartyReferenceId: this.newToRef.trim(),
      toRoleCode: this.newToRole,
      relationCode: this.newRelationCode
    };

    this.partyService.createRelation(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.createRelationModalOpen.set(false);
        this.notification.success('Relationship successfully established in network', 'Linkage Created');
        this.loadNetworkGraph();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to establish relationship', 'Error');
      }
    });
  }

  openOnboardModal(): void {
    this.onboardName = '';
    this.onboardType = 'ENTITY';
    this.onboardRole = 'SELLER';
    this.onboardPlatformRel = 'ONBOARDS';
    const userRef = this.userPartyRef() || this.partyService.currentUserPartyRef();
    this.onboardParentPartner = (!this.isPlatformAdmin() && userRef) ? userRef : '';
    this.onboardEmail = '';
    this.onboardUserRef = '';
    this.onboardModalOpen.set(true);
  }

  commitOnboard(): void {
    this.onboarding.set(true);
    const req: OnboardPartyRequest = {
      partyName: this.onboardName.trim(),
      partyType: this.onboardType,
      roleCode: this.onboardRole,
      relationWithPlatform: this.onboardPlatformRel,
      parentPartnerReferenceId: this.onboardParentPartner.trim() || undefined,
      email: this.onboardEmail.trim() || undefined,
      adminUserReferenceId: this.onboardUserRef.trim() || undefined
    };

    this.partyService.onboardParty(req).subscribe({
      next: (res) => {
        this.onboarding.set(false);
        this.onboardModalOpen.set(false);
        this.notification.success(`Party '${req.partyName}' onboarded and linked into ecosystem.`, 'Onboarded');
        if (res.data?.referenceId) {
          this.filterPivotRef.set(res.data.referenceId);
        }
        this.loadNetworkGraph();
      },
      error: (err) => {
        this.onboarding.set(false);
        this.notification.error(err.error?.message || 'Failed to onboard party', 'Onboarding Error');
      }
    });
  }

  // Utility helpers
  getRoleColor(role?: string): string {
    switch (role?.toUpperCase()) {
      case 'PLATFORM': return '#3b82f6';
      case 'PARTNER': return '#10b981';
      case 'SELLER': return '#f59e0b';
      case 'CREATOR': return '#8b5cf6';
      case 'INFLUENCER': return '#ec4899';
      case 'CUSTOMER': return '#64748b';
      default: return '#6366f1';
    }
  }

  getRoleBg(role?: string): string {
    switch (role?.toUpperCase()) {
      case 'PLATFORM': return 'rgba(59, 130, 246, 0.12)';
      case 'PARTNER': return 'rgba(16, 185, 129, 0.12)';
      case 'SELLER': return 'rgba(245, 158, 11, 0.12)';
      case 'CREATOR': return 'rgba(139, 92, 246, 0.12)';
      case 'INFLUENCER': return 'rgba(236, 72, 153, 0.12)';
      case 'CUSTOMER': return 'rgba(100, 116, 139, 0.12)';
      default: return 'rgba(99, 102, 241, 0.12)';
    }
  }

  getMarkerId(relationCode?: string): string {
    switch (relationCode?.toUpperCase()) {
      case 'MANAGES': return 'url(#arrow-manages)';
      case 'ONBOARDS': return 'url(#arrow-onboards)';
      case 'REPRESENTS': return 'url(#arrow-represents)';
      case 'SUPPLIES': return 'url(#arrow-supplies)';
      default: return 'url(#arrow-default)';
    }
  }

  getEdgeClass(relationCode?: string): string {
    switch (relationCode?.toUpperCase()) {
      case 'MANAGES': return 'edge-manages';
      case 'ONBOARDS': return 'edge-onboards';
      case 'REPRESENTS': return 'edge-represents';
      case 'SUPPLIES': return 'edge-supplies';
      case 'COLLABORATES_WITH': return 'edge-collaborates';
      default: return '';
    }
  }

  truncateText(str: string, maxLen: number): string {
    if (!str) return '';
    return str.length > maxLen ? str.substring(0, maxLen - 1) + '…' : str;
  }

  getInitials(name?: string): string {
    if (!name) return 'U';
    return name.substring(0, 2).toUpperCase();
  }
}
