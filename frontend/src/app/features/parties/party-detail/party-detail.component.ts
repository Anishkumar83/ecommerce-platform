import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin, of, catchError } from 'rxjs';
import { PartyService } from '../../../core/services/party.service';
import { NotificationService } from '../../../core/services/notification.service';
import {
  Party,
  PartyRole,
  PartyUser,
  PartyContact,
  PartyAddress,
  PartyRelation,
  PartyWorkflow,
  PartyAudit,
  PartyStatusRequest,
  AssignPartyRoleRequest,
  RevokePartyRoleRequest,
  AssociatePartyUserRequest,
  UnassociatePartyUserRequest,
  SavePartyContactRequest,
  SavePartyAddressRequest,
  CreatePartyRelationRequest,
  PartyWorkflowActionRequest,
  ContactType,
  AddressType
} from '../../../core/models/party.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TabsComponent, TabItem } from '../../../shared/components/tabs/tabs.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-party-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    TabsComponent,
    ModalComponent
  ],
  template: `
    <div class="party-detail-page animate-fade-in">
      @if (loading()) {
        <div class="loading-state surface-card">
          <div class="spinner"></div>
          <p>Loading party record from PostgreSQL store...</p>
        </div>
      } @else if (!party()) {
        <div class="empty-state-card surface-card">
          <h3>Party Not Found</h3>
          <p>The party with reference ID "{{ refId }}" could not be located.</p>
          <a routerLink="/party/people" class="btn btn-primary btn-sm">Return to Parties</a>
        </div>
      } @else {
        <!-- Page Header -->
        <app-page-header
          [title]="party()!.displayName"
          [subtitle]="'Reference ID: ' + party()!.referenceId"
          [breadcrumbs]="[
            { label: 'Dashboard', url: '/party/dashboard' },
            { label: 'Parties', url: '/party/people' },
            { label: party()!.displayName }
          ]"
        >
          <div class="header-action-btns">
            <button type="button" class="btn btn-secondary btn-sm" (click)="openStatusModal()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
              Update Status
            </button>
            <button type="button" class="btn btn-primary btn-sm" (click)="activeTab.set('workflow')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
              </svg>
              Workflow Engine
            </button>
          </div>
        </app-page-header>

        <!-- Executive Banner -->
        <div class="surface-card profile-banner">
          <div class="profile-avatar" [ngClass]="party()!.typeCode === 'PERSON' ? 'avatar-person' : 'avatar-entity'">
            @if (party()!.typeCode === 'PERSON') {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
              </svg>
            }
          </div>

          <div class="profile-info">
            <div class="profile-title-row">
              <h2 class="profile-display-name">{{ party()!.displayName }}</h2>
              <app-status-badge [status]="party()!.typeCode"></app-status-badge>
              <app-status-badge [status]="party()!.statusCode"></app-status-badge>
              <app-status-badge [status]="party()!.kycStatus"></app-status-badge>
            </div>
            @if (party()!.legalName) {
              <div class="legal-name-sub">Legal: {{ party()!.legalName }}</div>
            }
            <div class="meta-pills-row">
              <span class="meta-pill font-mono">ID: {{ party()!.referenceId }}</span>
              <span class="meta-pill">STEP: {{ party()!.workflowStep }}</span>
              <span class="meta-pill">VERSION: v{{ party()!.version }}</span>
              <span class="meta-pill text-secondary">Created: {{ party()!.createdAt | date:'mediumDate' }}</span>
            </div>
          </div>
        </div>

        <!-- 8 Tabs Navigation -->
        <app-tabs
          [tabs]="tabs"
          [activeTab]="activeTab()"
          (tabChange)="onTabChange($event)"
        ></app-tabs>

        <!-- TAB 1: OVERVIEW -->
        @if (activeTab() === 'overview') {
          <div class="tab-pane animate-fade-in">
            <div class="overview-grid">
              <div class="surface-card info-section">
                <h3 class="section-title">Identity & Governance Details</h3>
                <div class="info-rows">
                  <div class="info-row">
                    <span class="info-label">Internal Reference:</span>
                    <span class="info-value font-mono">{{ party()!.referenceId }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Classification:</span>
                    <span class="info-value">{{ party()!.typeCode }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Display Name:</span>
                    <span class="info-value font-weight-semibold">{{ party()!.displayName }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Legal Name:</span>
                    <span class="info-value">{{ party()!.legalName || '&mdash;' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Lifecycle Status:</span>
                    <span class="info-value">
                      <app-status-badge [status]="party()!.statusCode"></app-status-badge>
                    </span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Active State:</span>
                    <span class="info-value">
                      <app-status-badge [status]="party()!.activeCode"></app-status-badge>
                    </span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">KYC Verification:</span>
                    <span class="info-value">
                      <app-status-badge [status]="party()!.kycStatus"></app-status-badge>
                    </span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Workflow Step:</span>
                    <span class="info-value font-mono">{{ party()!.workflowStep }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Record Version:</span>
                    <span class="info-value font-mono">v{{ party()!.version }}</span>
                  </div>
                </div>
              </div>

              <div class="surface-card info-section">
                <h3 class="section-title">Ecosystem Summary</h3>
                <div class="summary-stats-box">
                  <div class="stat-mini">
                    <span class="stat-mini-val">{{ party()!.roles?.length ?? 0 }}</span>
                    <span class="stat-mini-lbl">Assigned Roles</span>
                  </div>
                  <div class="stat-mini">
                    <span class="stat-mini-val">{{ party()!.users?.length ?? 0 }}</span>
                    <span class="stat-mini-lbl">IAM Delegates</span>
                  </div>
                  <div class="stat-mini">
                    <span class="stat-mini-val">{{ party()!.contacts?.length ?? 0 }}</span>
                    <span class="stat-mini-lbl">Contacts</span>
                  </div>
                  <div class="stat-mini">
                    <span class="stat-mini-val">{{ party()!.addresses?.length ?? 0 }}</span>
                    <span class="stat-mini-lbl">Addresses</span>
                  </div>
                  <div class="stat-mini">
                    <span class="stat-mini-val">{{ relations().length }}</span>
                    <span class="stat-mini-lbl">Relationships</span>
                  </div>
                </div>

                <div class="timestamps-box">
                  <div class="ts-row">
                    <span class="ts-lbl">Created At:</span>
                    <span class="ts-val">{{ party()!.createdAt | date:'medium' }}</span>
                  </div>
                  <div class="ts-row">
                    <span class="ts-lbl">Last Updated:</span>
                    <span class="ts-val">{{ party()!.updatedAt | date:'medium' }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- TAB 2: ROLES -->
        @if (activeTab() === 'roles') {
          <div class="tab-pane animate-fade-in">
            <div class="tab-action-bar">
              <div>
                <h3 class="tab-heading">Assigned Business Roles</h3>
                <p class="tab-subheading">Commercial capabilities enabled for this party across e-commerce domains</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" (click)="roleModalOpen.set(true)">
                Assign Role
              </button>
            </div>

            <div class="surface-card table-wrapper">
              <table class="detail-data-table">
                <thead>
                  <tr>
                    <th>ROLE CODE</th>
                    <th>STATUS</th>
                    <th>ACTIVE</th>
                    <th>ASSIGNED DATE</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of party()!.roles; track r.referenceId) {
                    <tr>
                      <td>
                        <app-status-badge [status]="r.roleCode"></app-status-badge>
                      </td>
                      <td>
                        <app-status-badge [status]="r.statusCode"></app-status-badge>
                      </td>
                      <td>
                        <app-status-badge [status]="r.activeCode"></app-status-badge>
                      </td>
                      <td class="text-xs text-secondary">{{ r.createdAt | date:'medium' }}</td>
                      <td>
                        <button
                          type="button"
                          class="btn-revoke"
                          (click)="revokeRole(r.roleCode)"
                          title="Revoke Role"
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  }
                  @if (!party()!.roles || party()!.roles!.length === 0) {
                    <tr>
                      <td colspan="5" class="empty-table-msg">No commercial roles assigned to this party yet.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        <!-- TAB 3: USERS (IAM Associations) -->
        @if (activeTab() === 'users') {
          <div class="tab-pane animate-fade-in">
            <div class="tab-action-bar">
              <div>
                <h3 class="tab-heading">Associated IAM Users</h3>
                <p class="tab-subheading">Authentication users bound to this party with delegation authority</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" (click)="userModalOpen.set(true)">
                Associate User
              </button>
            </div>

            <div class="surface-card table-wrapper">
              <table class="detail-data-table">
                <thead>
                  <tr>
                    <th>USER REF ID</th>
                    <th>USERNAME / EMAIL</th>
                    <th>RELATION CODE</th>
                    <th>STATUS</th>
                    <th>ACTIVE</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  @for (u of party()!.users; track u.referenceId) {
                    <tr>
                      <td class="font-mono text-primary">{{ u.userReferenceId }}</td>
                      <td>
                        <div class="user-cell-meta">
                          <span class="user-uname">{{ u.username || 'IAM User' }}</span>
                          @if (u.userEmail) {
                            <span class="user-eml">{{ u.userEmail }}</span>
                          }
                        </div>
                      </td>
                      <td>
                        <app-status-badge [status]="u.relationCode"></app-status-badge>
                      </td>
                      <td>
                        <app-status-badge [status]="u.statusCode"></app-status-badge>
                      </td>
                      <td>
                        <app-status-badge [status]="u.activeCode"></app-status-badge>
                      </td>
                      <td>
                        <button
                          type="button"
                          class="btn-revoke"
                          (click)="unassociateUser(u.userReferenceId, u.relationCode)"
                          title="Remove User Binding"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  }
                  @if (!party()!.users || party()!.users!.length === 0) {
                    <tr>
                      <td colspan="6" class="empty-table-msg">No IAM users associated with this party.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        <!-- TAB 4: CONTACTS -->
        @if (activeTab() === 'contacts') {
          <div class="tab-pane animate-fade-in">
            <div class="tab-action-bar">
              <div>
                <h3 class="tab-heading">Communication Contacts</h3>
                <p class="tab-subheading">Email, mobile, and phone communication channels</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" (click)="contactModalOpen.set(true)">
                Add Contact
              </button>
            </div>

            <div class="surface-card table-wrapper">
              <table class="detail-data-table">
                <thead>
                  <tr>
                    <th>TYPE</th>
                    <th>CONTACT VALUE</th>
                    <th>PRIMARY</th>
                    <th>VERIFIED</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of party()!.contacts; track c.referenceId) {
                    <tr>
                      <td>
                        <span class="font-weight-semibold">{{ c.contactType }}</span>
                      </td>
                      <td class="font-mono">{{ c.contactValue }}</td>
                      <td>
                        @if (c.isPrimary) {
                          <span class="badge-primary-flag">PRIMARY</span>
                        } @else {
                          <span class="text-secondary text-xs">&mdash;</span>
                        }
                      </td>
                      <td>
                        <app-status-badge [status]="c.isVerified ? 'VERIFIED' : 'PENDING'"></app-status-badge>
                      </td>
                      <td>
                        <app-status-badge [status]="c.statusCode"></app-status-badge>
                      </td>
                      <td>
                        <button
                          type="button"
                          class="btn-revoke"
                          (click)="deleteContact(c.referenceId)"
                          title="Delete Contact"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  }
                  @if (!party()!.contacts || party()!.contacts!.length === 0) {
                    <tr>
                      <td colspan="6" class="empty-table-msg">No contact channels configured.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        <!-- TAB 5: ADDRESSES -->
        @if (activeTab() === 'addresses') {
          <div class="tab-pane animate-fade-in">
            <div class="tab-action-bar">
              <div>
                <h3 class="tab-heading">Addresses & Locations</h3>
                <p class="tab-subheading">Physical locations, billing, shipping, and legal entity registrations</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" (click)="addressModalOpen.set(true)">
                Add Address
              </button>
            </div>

            <div class="addresses-grid">
              @for (a of party()!.addresses; track a.referenceId) {
                <div class="surface-card address-card" [class.is-primary-addr]="a.isPrimary">
                  <div class="addr-header">
                    <span class="addr-type">{{ a.addressType }}</span>
                    @if (a.isPrimary) {
                      <span class="badge-primary-flag">PRIMARY</span>
                    }
                    <button
                      type="button"
                      class="btn-delete-addr"
                      (click)="deleteAddress(a.referenceId)"
                      title="Delete Address"
                    >
                      &times;
                    </button>
                  </div>
                  <div class="addr-body">
                    <div class="addr-line">{{ a.addressLine1 }}</div>
                    @if (a.addressLine2) {
                      <div class="addr-line text-secondary">{{ a.addressLine2 }}</div>
                    }
                    <div class="addr-line">
                      {{ a.city }}@if (a.state) {, {{ a.state }}} {{ a.postalCode }}
                    </div>
                    <div class="addr-line country-code font-mono">{{ a.countryCode }}</div>
                  </div>
                  <div class="addr-footer">
                    <app-status-badge [status]="a.statusCode"></app-status-badge>
                    <span class="text-xs text-secondary">{{ a.createdAt | date:'shortDate' }}</span>
                  </div>
                </div>
              }
              @if (!party()!.addresses || party()!.addresses!.length === 0) {
                <div class="surface-card empty-card full-span">
                  <p>No physical or registered addresses found for this party.</p>
                </div>
              }
            </div>
          </div>
        }

        <!-- TAB 6: RELATIONSHIPS -->
        @if (activeTab() === 'relationships') {
          <div class="tab-pane animate-fade-in">
            <div class="tab-action-bar">
              <div>
                <h3 class="tab-heading">Role-Aware Party Relationships</h3>
                <p class="tab-subheading">Parent-subsidiary, agency, merchant, or supplier linkages</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" (click)="relationModalOpen.set(true)">
                Create Relationship
              </button>
            </div>

            <div class="surface-card table-wrapper">
              <table class="detail-data-table">
                <thead>
                  <tr>
                    <th>FROM PARTY</th>
                    <th>FROM ROLE</th>
                    <th>RELATIONSHIP</th>
                    <th>TO ROLE</th>
                    <th>TO PARTY</th>
                    <th>STATUS</th>
                    <th>EFFECTIVE</th>
                  </tr>
                </thead>
                <tbody>
                  @for (rel of relations(); track rel.referenceId) {
                    <tr>
                      <td>
                        <span class="party-link" [class.text-primary]="rel.fromPartyReferenceId === party()!.referenceId">
                          {{ rel.fromPartyName || rel.fromPartyReferenceId }}
                        </span>
                      </td>
                      <td>
                        <app-status-badge [status]="rel.fromRoleCode"></app-status-badge>
                      </td>
                      <td>
                        <span class="rel-tag">{{ rel.relationCode }}</span>
                      </td>
                      <td>
                        <app-status-badge [status]="rel.toRoleCode"></app-status-badge>
                      </td>
                      <td>
                        <span class="party-link" [class.text-primary]="rel.toPartyReferenceId === party()!.referenceId">
                          {{ rel.toPartyName || rel.toPartyReferenceId }}
                        </span>
                      </td>
                      <td>
                        <app-status-badge [status]="rel.statusCode"></app-status-badge>
                      </td>
                      <td class="text-xs text-secondary">
                        {{ rel.effectiveFrom | date:'shortDate' }} &rarr; {{ rel.effectiveTo ? (rel.effectiveTo | date:'shortDate') : 'Permanent' }}
                      </td>
                    </tr>
                  }
                  @if (relations().length === 0) {
                    <tr>
                      <td colspan="7" class="empty-table-msg">No relationships configured for this party.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        <!-- TAB 7: WORKFLOW ENGINE -->
        @if (activeTab() === 'workflow') {
          <div class="tab-pane animate-fade-in">
            <div class="tab-action-bar">
              <div>
                <h3 class="tab-heading">KYC & Onboarding Workflow Engine</h3>
                <p class="tab-subheading">Finite state machine transitions and compliance governance</p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" (click)="loadWorkflow()">
                Refresh Workflow State
              </button>
            </div>

            @if (workflow()) {
              <div class="workflow-card surface-card">
                <div class="wf-status-header">
                  <div class="wf-status-item">
                    <span class="wf-label">Current Status</span>
                    <app-status-badge [status]="workflow()!.currentStatus"></app-status-badge>
                  </div>
                  <div class="wf-status-item">
                    <span class="wf-label">Workflow Step</span>
                    <span class="wf-step-pill font-mono">{{ workflow()!.currentStep }}</span>
                  </div>
                  <div class="wf-status-item">
                    <span class="wf-label">KYC Status</span>
                    <app-status-badge [status]="workflow()!.kycStatus"></app-status-badge>
                  </div>
                  <div class="wf-status-item">
                    <span class="wf-label">KYC Mandated</span>
                    <span class="font-weight-semibold">{{ workflow()!.kycRequired ? 'REQUIRED' : 'EXEMPT' }}</span>
                  </div>
                </div>

                <div class="wf-actions-section">
                  <h4 class="wf-action-title">Available Governance Transitions:</h4>
                  <div class="wf-action-buttons">
                    @for (act of workflow()!.availableActions; track act) {
                      <button
                        type="button"
                        class="btn-wf-action"
                        [ngClass]="getWfBtnClass(act)"
                        [disabled]="submitting()"
                        (click)="executeWorkflowAction(act)"
                      >
                        {{ act }}
                      </button>
                    }
                    @if (!workflow()!.availableActions || workflow()!.availableActions.length === 0) {
                      <p class="text-secondary text-sm">No actions currently permitted in state {{ workflow()!.currentStatus }}.</p>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        }

        <!-- TAB 8: AUDIT TRAIL -->
        @if (activeTab() === 'audit') {
          <div class="tab-pane animate-fade-in">
            <div class="tab-action-bar">
              <div>
                <h3 class="tab-heading">Party Audit & Change History</h3>
                <p class="tab-subheading">Immutable cryptographic audit trail of state transitions, field changes, and actors</p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" (click)="loadAuditLogs()">
                Refresh Trail
              </button>
            </div>

            <div class="surface-card table-wrapper">
              <table class="detail-data-table">
                <thead>
                  <tr>
                    <th>EVENT NAME</th>
                    <th>EVENT TYPE</th>
                    <th>ACTOR</th>
                    <th>SOURCE</th>
                    <th>CHANGED FIELDS</th>
                    <th>TIMESTAMP</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of auditLogs(); track a.referenceId) {
                    <tr>
                      <td class="font-weight-semibold">{{ a.eventName }}</td>
                      <td>
                        <span class="badge-step">{{ a.eventType }}</span>
                      </td>
                      <td class="font-mono">{{ a.actor }}</td>
                      <td class="text-xs text-secondary">{{ a.source }}</td>
                      <td class="font-mono text-xs">{{ a.changedFields || '&mdash;' }}</td>
                      <td class="text-xs text-secondary">{{ a.createdAt | date:'medium' }}</td>
                    </tr>
                  }
                  @if (auditLogs().length === 0) {
                    <tr>
                      <td colspan="6" class="empty-table-msg">No audit records found for this party.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      }

      <!-- MODALS -->

      <!-- 1. Status Update Modal -->
      <app-modal
        [isOpen]="statusModalOpen()"
        title="Update Lifecycle Status"
        maxWidth="460px"
        (close)="statusModalOpen.set(false)"
      >
        <div class="modal-form-content">
          <div class="form-group">
            <label for="statusSelect" class="form-label">New Status</label>
            <select id="statusSelect" class="form-control form-select" [(ngModel)]="newStatus">
              <option value="DRAFT">DRAFT</option>
              <option value="KYC_PENDING">KYC_PENDING</option>
              <option value="VERIFIED">VERIFIED</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="TERMINATED">TERMINATED</option>
            </select>
          </div>

          <div class="form-group">
            <label for="statusReason" class="form-label">Reason / Governance Notes</label>
            <textarea
              id="statusReason"
              class="form-control"
              rows="3"
              placeholder="State reason for transition..."
              [(ngModel)]="statusReason"
            ></textarea>
          </div>
        </div>

        <div footer class="modal-footer-btns">
          <button type="button" class="btn btn-secondary" (click)="statusModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="confirmStatusUpdate()">
            Apply Status
          </button>
        </div>
      </app-modal>

      <!-- 2. Assign Role Modal -->
      <app-modal
        [isOpen]="roleModalOpen()"
        title="Assign Business Role"
        maxWidth="460px"
        (close)="roleModalOpen.set(false)"
      >
        <div class="modal-form-content">
          <div class="form-group">
            <label for="roleCodeSelect" class="form-label">Role Code</label>
            <select id="roleCodeSelect" class="form-control form-select" [(ngModel)]="newRoleCode">
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="SELLER">SELLER</option>
              <option value="PARTNER">PARTNER</option>
              <option value="CREATOR">CREATOR</option>
              <option value="INFLUENCER">INFLUENCER</option>
            </select>
          </div>
        </div>

        <div footer class="modal-footer-btns">
          <button type="button" class="btn btn-secondary" (click)="roleModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="confirmAssignRole()">
            Assign Role
          </button>
        </div>
      </app-modal>

      <!-- 3. Associate User Modal -->
      <app-modal
        [isOpen]="userModalOpen()"
        title="Associate IAM User"
        maxWidth="460px"
        (close)="userModalOpen.set(false)"
      >
        <div class="modal-form-content">
          <div class="form-group">
            <label for="userRefInput" class="form-label">IAM User Reference ID <span class="required">*</span></label>
            <input
              id="userRefInput"
              type="text"
              class="form-control font-mono"
              placeholder="e.g. USR20260926001"
              [(ngModel)]="newUserRefId"
            />
            <span class="form-hint">Reference ID of user from Identity Service (port 8081).</span>
          </div>

          <div class="form-group">
            <label for="relationSelect" class="form-label">Relation Code</label>
            <select id="relationSelect" class="form-control form-select" [(ngModel)]="newUserRelation">
              <option value="OWNER">OWNER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="MEMBER">MEMBER</option>
              <option value="CONTACT">CONTACT</option>
            </select>
          </div>
        </div>

        <div footer class="modal-footer-btns">
          <button type="button" class="btn btn-secondary" (click)="userModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="submitting() || !newUserRefId" (click)="confirmAssociateUser()">
            Associate User
          </button>
        </div>
      </app-modal>

      <!-- 4. Add Contact Modal -->
      <app-modal
        [isOpen]="contactModalOpen()"
        title="Add Communication Contact"
        maxWidth="460px"
        (close)="contactModalOpen.set(false)"
      >
        <div class="modal-form-content">
          <div class="form-group">
            <label for="contactType" class="form-label">Contact Type</label>
            <select id="contactType" class="form-control form-select" [(ngModel)]="newContactType">
              <option value="EMAIL">EMAIL</option>
              <option value="MOBILE">MOBILE</option>
              <option value="PHONE">PHONE</option>
            </select>
          </div>

          <div class="form-group">
            <label for="contactVal" class="form-label">Contact Value <span class="required">*</span></label>
            <input
              id="contactVal"
              type="text"
              class="form-control"
              placeholder="email@example.com or +1 555-0100"
              [(ngModel)]="newContactValue"
            />
          </div>

          <div class="form-check">
            <label class="check-label">
              <input type="checkbox" [(ngModel)]="newContactPrimary" />
              Mark as Primary Contact
            </label>
          </div>
        </div>

        <div footer class="modal-footer-btns">
          <button type="button" class="btn btn-secondary" (click)="contactModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="submitting() || !newContactValue" (click)="confirmAddContact()">
            Save Contact
          </button>
        </div>
      </app-modal>

      <!-- 5. Add Address Modal -->
      <app-modal
        [isOpen]="addressModalOpen()"
        title="Add Address"
        maxWidth="500px"
        (close)="addressModalOpen.set(false)"
      >
        <div class="modal-form-content">
          <div class="form-grid-modal">
            <div class="form-group">
              <label for="addrType" class="form-label">Address Type</label>
              <select id="addrType" class="form-control form-select" [(ngModel)]="newAddrType">
                <option value="BUSINESS">BUSINESS</option>
                <option value="REGISTERED">REGISTERED</option>
                <option value="RESIDENTIAL">RESIDENTIAL</option>
                <option value="BILLING">BILLING</option>
                <option value="SHIPPING">SHIPPING</option>
              </select>
            </div>

            <div class="form-group">
              <label for="addrCountry" class="form-label">Country Code</label>
              <input id="addrCountry" type="text" class="form-control font-mono" maxlength="2" [(ngModel)]="newAddrCountry"/>
            </div>

            <div class="form-group full-span">
              <label for="addrLine1" class="form-label">Address Line 1 <span class="required">*</span></label>
              <input id="addrLine1" type="text" class="form-control" [(ngModel)]="newAddrLine1"/>
            </div>

            <div class="form-group full-span">
              <label for="addrLine2" class="form-label">Address Line 2</label>
              <input id="addrLine2" type="text" class="form-control" [(ngModel)]="newAddrLine2"/>
            </div>

            <div class="form-group">
              <label for="addrCity" class="form-label">City</label>
              <input id="addrCity" type="text" class="form-control" [(ngModel)]="newAddrCity"/>
            </div>

            <div class="form-group">
              <label for="addrState" class="form-label">State / Province</label>
              <input id="addrState" type="text" class="form-control" [(ngModel)]="newAddrState"/>
            </div>

            <div class="form-group">
              <label for="addrPostal" class="form-label">Postal Code</label>
              <input id="addrPostal" type="text" class="form-control" [(ngModel)]="newAddrPostal"/>
            </div>

            <div class="form-group">
              <label class="check-label" style="margin-top: 26px;">
                <input type="checkbox" [(ngModel)]="newAddrPrimary" />
                Primary Address
              </label>
            </div>
          </div>
        </div>

        <div footer class="modal-footer-btns">
          <button type="button" class="btn btn-secondary" (click)="addressModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="submitting() || !newAddrLine1" (click)="confirmAddAddress()">
            Save Address
          </button>
        </div>
      </app-modal>

      <!-- 6. Create Relationship Modal -->
      <app-modal
        [isOpen]="relationModalOpen()"
        title="Create Role-Aware Relationship"
        maxWidth="520px"
        (close)="relationModalOpen.set(false)"
      >
        <div class="modal-form-content">
          <div class="form-group">
            <label for="targetPartyRef" class="form-label">Target Party Reference ID <span class="required">*</span></label>
            <input
              id="targetPartyRef"
              type="text"
              class="form-control font-mono"
              placeholder="e.g. PTY20260926002"
              [(ngModel)]="newRelTargetRef"
            />
          </div>

          <div class="form-group">
            <label for="fromRoleSelect" class="form-label">Source Role (This Party)</label>
            <select id="fromRoleSelect" class="form-control form-select" [(ngModel)]="newRelFromRole">
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="SELLER">SELLER</option>
              <option value="PARTNER">PARTNER</option>
              <option value="CREATOR">CREATOR</option>
              <option value="INFLUENCER">INFLUENCER</option>
            </select>
          </div>

          <div class="form-group">
            <label for="relationCodeSelect" class="form-label">Relationship Code</label>
            <select id="relationCodeSelect" class="form-control form-select" [(ngModel)]="newRelCode">
              <option value="OWNS">OWNS &mdash; Parent entity owns target entity</option>
              <option value="SUBSIDIARY_OF">SUBSIDIARY_OF &mdash; Subsidiary branch</option>
              <option value="MANAGES">MANAGES &mdash; Agency / Management delegation</option>
              <option value="REPRESENTS">REPRESENTS &mdash; Talent representation</option>
              <option value="PARTNERS_WITH">PARTNERS_WITH &mdash; Strategic commercial ally</option>
              <option value="SUPPLIES">SUPPLIES &mdash; Supplier / Vendor relationship</option>
            </select>
          </div>

          <div class="form-group">
            <label for="toRoleSelect" class="form-label">Target Role</label>
            <select id="toRoleSelect" class="form-control form-select" [(ngModel)]="newRelToRole">
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="SELLER">SELLER</option>
              <option value="PARTNER">PARTNER</option>
              <option value="CREATOR">CREATOR</option>
              <option value="INFLUENCER">INFLUENCER</option>
            </select>
          </div>
        </div>

        <div footer class="modal-footer-btns">
          <button type="button" class="btn btn-secondary" (click)="relationModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="submitting() || !newRelTargetRef" (click)="confirmCreateRelation()">
            Establish Relationship
          </button>
        </div>
      </app-modal>
    </div>
  `,
  styles: [`
    .party-detail-page {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      max-width: 1600px;
      margin: 0 auto;
    }

    .header-action-btns {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .btn-icon-svg {
      width: 15px;
      height: 15px;
      margin-right: 6px;
    }

    /* Executive Profile Banner */
    .profile-banner {
      display: flex;
      align-items: center;
      gap: var(--space-5);
      padding: var(--space-6);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      flex-wrap: wrap;
    }

    .profile-avatar {
      width: 64px;
      height: 64px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      svg {
        width: 32px;
        height: 32px;
      }

      &.avatar-person {
        background: var(--color-primary-light);
        color: var(--color-primary);
        border: 1px solid var(--color-primary-border);
      }

      &.avatar-entity {
        background: rgba(245, 158, 11, 0.12);
        color: #f59e0b;
        border: 1px solid rgba(245, 158, 11, 0.3);
      }
    }

    .profile-info {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
    }

    .profile-title-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .profile-display-name {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0;
    }

    .legal-name-sub {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      font-weight: var(--font-weight-medium);
    }

    .meta-pills-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      margin-top: 4px;
    }

    .meta-pill {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
    }

    /* Tabs & Content */
    .tab-pane {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .tab-action-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--space-2);
    }

    .tab-heading {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .tab-subheading {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 2px 0 0 0;
    }

    /* Overview Grid */
    .overview-grid {
      display: grid;
      grid-template-columns: 3fr 2fr;
      gap: var(--space-4);

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    .info-section {
      padding: var(--space-5);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .section-title {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .info-rows {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: var(--font-size-sm);
      padding-bottom: var(--space-2);
      border-bottom: 1px solid var(--border-subtle);

      &:last-child {
        border-bottom: none;
        padding-bottom: 0;
      }
    }

    .info-label {
      color: var(--text-secondary);
    }

    .info-value {
      color: var(--text-primary);
    }

    .summary-stats-box {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
      gap: var(--space-3);
      padding: var(--space-4);
      background: var(--bg-surface-elevated);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
    }

    .stat-mini {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }

    .stat-mini-val {
      font-size: 1.5rem;
      font-weight: var(--font-weight-bold);
      color: var(--color-primary);
    }

    .stat-mini-lbl {
      font-size: 11px;
      color: var(--text-secondary);
    }

    .timestamps-box {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      font-size: var(--font-size-xs);
    }

    .ts-row {
      display: flex;
      justify-content: space-between;
    }

    .ts-lbl { color: var(--text-secondary); }
    .ts-val { color: var(--text-primary); }

    /* Tables */
    .table-wrapper {
      padding: var(--space-4);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      overflow-x: auto;
    }

    .detail-data-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: var(--font-size-sm);

      th {
        padding: var(--space-3) var(--space-4);
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.05em;
        color: var(--text-secondary);
        border-bottom: 1px solid var(--border-subtle);
        background: var(--bg-surface-elevated);
      }

      td {
        padding: var(--space-3) var(--space-4);
        border-bottom: 1px solid var(--border-subtle);
        color: var(--text-primary);
        vertical-align: middle;
      }
    }

    .empty-table-msg {
      text-align: center;
      color: var(--text-secondary);
      padding: var(--space-6) !important;
    }

    .btn-revoke {
      background: none;
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #ef4444;
      padding: 4px 8px;
      border-radius: var(--radius-sm);
      font-size: var(--font-size-xs);
      cursor: pointer;
      transition: all var(--transition-fast);

      &:hover {
        background: rgba(239, 68, 68, 0.1);
      }
    }

    .user-cell-meta {
      display: flex;
      flex-direction: column;
    }

    .user-uname { font-weight: var(--font-weight-medium); }
    .user-eml { font-size: var(--font-size-xs); color: var(--text-secondary); }

    .badge-primary-flag {
      background: rgba(99, 102, 241, 0.15);
      color: var(--color-primary, #4f46e5);
      border: 1px solid rgba(99, 102, 241, 0.3);
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: var(--radius-sm);
    }

    .badge-step {
      font-size: 11px;
      padding: 2px 6px;
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
    }

    /* Addresses Grid */
    .addresses-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: var(--space-4);
    }

    .address-card {
      padding: var(--space-4);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);

      &.is-primary-addr {
        border-color: var(--color-primary-border);
      }
    }

    .addr-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .addr-type {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .btn-delete-addr {
      background: none;
      border: none;
      font-size: 1.2rem;
      color: var(--text-secondary);
      cursor: pointer;

      &:hover { color: #ef4444; }
    }

    .addr-body {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: var(--font-size-sm);
    }

    .addr-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: auto;
      padding-top: var(--space-2);
      border-top: 1px solid var(--border-subtle);
    }

    .rel-tag {
      font-size: var(--font-size-xs);
      font-weight: 700;
      color: #6366f1;
      background: rgba(99, 102, 241, 0.1);
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      border: 1px solid rgba(99, 102, 241, 0.25);
    }

    /* Workflow card */
    .workflow-card {
      padding: var(--space-6);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .wf-status-header {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: var(--space-4);
      padding: var(--space-4);
      background: var(--bg-surface-elevated);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
    }

    .wf-status-item {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .wf-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-secondary);
      letter-spacing: 0.05em;
    }

    .wf-step-pill {
      font-size: var(--font-size-sm);
      font-weight: 600;
      color: var(--color-primary);
    }

    .wf-actions-section {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .wf-action-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .wf-action-buttons {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .btn-wf-action {
      padding: 8px 16px;
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      cursor: pointer;
      border: 1px solid transparent;
      transition: all var(--transition-fast);

      &.wf-btn-primary {
        background: var(--color-primary, #4f46e5);
        color: #ffffff;
        &:hover { background: var(--color-primary-dark, #4338ca); }
      }
      &.wf-btn-success {
        background: #10b981;
        color: #ffffff;
        &:hover { background: #059669; }
      }
      &.wf-btn-warning {
        background: #f59e0b;
        color: #ffffff;
        &:hover { background: #d97706; }
      }
      &.wf-btn-danger {
        background: #ef4444;
        color: #ffffff;
        &:hover { background: #dc2626; }
      }
    }

    /* Modal Form Content */
    .modal-form-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .form-grid-modal {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-3);
    }

    .full-span {
      grid-column: 1 / -1;
    }

    .modal-footer-btns {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
    }

    .loading-state, .empty-state-card {
      padding: var(--space-8);
      text-align: center;
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
    }

    .spinner {
      width: 32px;
      height: 32px;
      border: 3px solid var(--border-subtle);
      border-top-color: var(--color-primary);
      border-radius: 50%;
      margin: 0 auto var(--space-3);
      animation: spin 1s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class PartyDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly partyService = inject(PartyService);
  private readonly notification = inject(NotificationService);

  readonly party = signal<Party | null>(null);
  readonly workflow = signal<PartyWorkflow | null>(null);
  readonly relations = signal<PartyRelation[]>([]);
  readonly auditLogs = signal<PartyAudit[]>([]);

  readonly loading = signal<boolean>(true);
  readonly submitting = signal<boolean>(false);
  readonly activeTab = signal<string>('overview');

  refId = '';

  readonly tabs: TabItem[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'roles', label: 'Roles' },
    { id: 'users', label: 'IAM Users' },
    { id: 'contacts', label: 'Contacts' },
    { id: 'addresses', label: 'Addresses' },
    { id: 'relationships', label: 'Relationships' },
    { id: 'workflow', label: 'Workflow Engine' },
    { id: 'audit', label: 'Audit Trail' }
  ];

  // Modals state
  readonly statusModalOpen = signal<boolean>(false);
  readonly roleModalOpen = signal<boolean>(false);
  readonly userModalOpen = signal<boolean>(false);
  readonly contactModalOpen = signal<boolean>(false);
  readonly addressModalOpen = signal<boolean>(false);
  readonly relationModalOpen = signal<boolean>(false);

  // Form values
  newStatus = 'ACTIVE';
  statusReason = '';
  newRoleCode = 'SELLER';
  newUserRefId = '';
  newUserRelation = 'ADMIN';

  newContactType: ContactType = 'EMAIL';
  newContactValue = '';
  newContactPrimary = false;

  newAddrType: AddressType = 'BUSINESS';
  newAddrLine1 = '';
  newAddrLine2 = '';
  newAddrCity = '';
  newAddrState = '';
  newAddrPostal = '';
  newAddrCountry = 'US';
  newAddrPrimary = false;

  newRelTargetRef = '';
  newRelFromRole = 'SELLER';
  newRelToRole = 'CUSTOMER';
  newRelCode = 'OWNS';

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      this.refId = params.get('id') || '';
      if (this.refId) {
        this.loadParty();
      }
    });
  }

  loadParty(): void {
    this.loading.set(true);
    this.partyService.getPartyDetail(this.refId).subscribe({
      next: (res) => {
        if (res.data) {
          this.party.set(res.data);
          this.newStatus = res.data.statusCode;
        }
        this.loading.set(false);
        this.loadRelatedData();
      },
      error: (err) => {
        this.loading.set(false);
        this.notification.error('Failed to load party details', 'Error');
      }
    });
  }

  loadRelatedData(): void {
    this.loadRelations();
    this.loadWorkflow();
  }

  onTabChange(tabId: string): void {
    this.activeTab.set(tabId);
    if (tabId === 'audit') {
      this.loadAuditLogs();
    } else if (tabId === 'workflow') {
      this.loadWorkflow();
    } else if (tabId === 'relationships') {
      this.loadRelations();
    }
  }

  loadRelations(): void {
    this.partyService.searchRelations({ partyReferenceId: this.refId, page: 0, size: 50 }).subscribe({
      next: (res) => {
        if (res.data) {
          this.relations.set(res.data.items || res.data.content || []);
        }
      }
    });
  }

  loadWorkflow(): void {
    this.partyService.getWorkflowStatus(this.refId).subscribe({
      next: (res) => {
        if (res.data) {
          this.workflow.set(res.data);
        }
      }
    });
  }

  loadAuditLogs(): void {
    this.partyService.searchAudit({ partyReferenceId: this.refId, page: 0, size: 50 }).subscribe({
      next: (res) => {
        if (res.data) {
          this.auditLogs.set(res.data.items || res.data.content || []);
        }
      }
    });
  }

  openStatusModal(): void {
    const p = this.party();
    if (p) this.newStatus = p.statusCode;
    this.statusReason = '';
    this.statusModalOpen.set(true);
  }

  confirmStatusUpdate(): void {
    const p = this.party();
    if (!p) return;

    this.submitting.set(true);
    const req: PartyStatusRequest = {
      referenceId: p.referenceId,
      statusCode: this.newStatus,
      reason: this.statusReason,
      version: p.version
    };

    this.partyService.updateStatus(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.statusModalOpen.set(false);
        this.notification.success(`Party status updated to ${this.newStatus}`, 'Status Updated');
        this.loadParty();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to update status', 'Error');
      }
    });
  }

  confirmAssignRole(): void {
    const p = this.party();
    if (!p) return;

    this.submitting.set(true);
    const req: AssignPartyRoleRequest = {
      partyReferenceId: p.referenceId,
      roleCode: this.newRoleCode
    };

    this.partyService.assignRole(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.roleModalOpen.set(false);
        this.notification.success(`Role ${this.newRoleCode} assigned`, 'Success');
        this.loadParty();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to assign role', 'Error');
      }
    });
  }

  revokeRole(roleCode: string): void {
    const p = this.party();
    if (!p) return;

    const req: RevokePartyRoleRequest = {
      partyReferenceId: p.referenceId,
      roleCode
    };

    this.partyService.revokeRole(req).subscribe({
      next: () => {
        this.notification.success(`Role ${roleCode} revoked`, 'Success');
        this.loadParty();
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Failed to revoke role', 'Error');
      }
    });
  }

  confirmAssociateUser(): void {
    const p = this.party();
    if (!p) return;

    this.submitting.set(true);
    const req: AssociatePartyUserRequest = {
      partyReferenceId: p.referenceId,
      userReferenceId: this.newUserRefId,
      relationCode: this.newUserRelation
    };

    this.partyService.associateUser(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.userModalOpen.set(false);
        this.notification.success('IAM user associated with party', 'User Bound');
        this.newUserRefId = '';
        this.loadParty();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to associate user', 'Error');
      }
    });
  }

  unassociateUser(userReferenceId: string, relationCode?: string): void {
    const p = this.party();
    if (!p) return;

    const req: UnassociatePartyUserRequest = {
      partyReferenceId: p.referenceId,
      userReferenceId,
      relationCode
    };

    this.partyService.unassociateUser(req).subscribe({
      next: () => {
        this.notification.success('IAM user unassociated', 'Success');
        this.loadParty();
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Failed to unassociate user', 'Error');
      }
    });
  }

  confirmAddContact(): void {
    const p = this.party();
    if (!p) return;

    this.submitting.set(true);
    const req: SavePartyContactRequest = {
      partyReferenceId: p.referenceId,
      contactType: this.newContactType,
      contactValue: this.newContactValue,
      isPrimary: this.newContactPrimary
    };

    this.partyService.saveContact(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.contactModalOpen.set(false);
        this.newContactValue = '';
        this.notification.success('Contact saved', 'Success');
        this.loadParty();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to save contact', 'Error');
      }
    });
  }

  deleteContact(contactRefId: string): void {
    this.partyService.deleteContact(contactRefId).subscribe({
      next: () => {
        this.notification.success('Contact deleted', 'Success');
        this.loadParty();
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Failed to delete contact', 'Error');
      }
    });
  }

  confirmAddAddress(): void {
    const p = this.party();
    if (!p) return;

    this.submitting.set(true);
    const req: SavePartyAddressRequest = {
      partyReferenceId: p.referenceId,
      addressType: this.newAddrType,
      addressLine1: this.newAddrLine1,
      addressLine2: this.newAddrLine2 || undefined,
      city: this.newAddrCity,
      state: this.newAddrState || undefined,
      postalCode: this.newAddrPostal,
      countryCode: this.newAddrCountry,
      isPrimary: this.newAddrPrimary
    };

    this.partyService.saveAddress(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.addressModalOpen.set(false);
        this.newAddrLine1 = '';
        this.newAddrLine2 = '';
        this.notification.success('Address saved', 'Success');
        this.loadParty();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to save address', 'Error');
      }
    });
  }

  deleteAddress(addressRefId: string): void {
    this.partyService.deleteAddress(addressRefId).subscribe({
      next: () => {
        this.notification.success('Address deleted', 'Success');
        this.loadParty();
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Failed to delete address', 'Error');
      }
    });
  }

  confirmCreateRelation(): void {
    const p = this.party();
    if (!p) return;

    this.submitting.set(true);
    const req: CreatePartyRelationRequest = {
      fromPartyReferenceId: p.referenceId,
      fromRoleCode: this.newRelFromRole,
      toPartyReferenceId: this.newRelTargetRef,
      toRoleCode: this.newRelToRole,
      relationCode: this.newRelCode
    };

    this.partyService.createRelation(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.relationModalOpen.set(false);
        this.newRelTargetRef = '';
        this.notification.success('Relationship created successfully', 'Success');
        this.loadRelations();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to create relationship', 'Error');
      }
    });
  }

  executeWorkflowAction(action: string): void {
    const p = this.party();
    if (!p) return;

    this.submitting.set(true);
    const req: PartyWorkflowActionRequest = {
      partyReferenceId: p.referenceId,
      action,
      comments: `Executed via Admin console by operator`,
      version: p.version
    };

    this.partyService.processWorkflowAction(req).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.notification.success(`Workflow advanced: action ${action} executed!`, 'Workflow Transitioned');
        this.loadParty();
        this.loadWorkflow();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Workflow transition failed', 'Workflow Error');
      }
    });
  }

  getWfBtnClass(action: string): string {
    switch (action) {
      case 'ACTIVATE':
      case 'APPROVE_KYC':
      case 'REACTIVATE':
        return 'wf-btn-success';
      case 'SUBMIT_KYC':
        return 'wf-btn-primary';
      case 'REJECT_KYC':
      case 'SUSPEND':
        return 'wf-btn-warning';
      case 'TERMINATE':
        return 'wf-btn-danger';
      default:
        return 'wf-btn-primary';
    }
  }
}
