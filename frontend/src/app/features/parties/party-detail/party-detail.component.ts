import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { map, Observable } from 'rxjs';
import {
  AddressType,
  ContactType,
  Party,
  PartyAddress,
  PartyAudit,
  PartyContact,
  PartyRelation,
} from '../../../core/models/party.models';
import { NotificationService } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { PartyService } from '../../../core/services/party.service';
import { ActivityFilter } from '../../activity/activity-feed';
import { ActivityListComponent } from '../../activity/activity-list.component';
import { UserService } from '../../../core/services/user.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TabItem, TabsComponent } from '../../../shared/components/tabs/tabs.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { kycLabel, PARTY_ROLES, PARTY_STATUSES, statusLabel, typeLabel } from '../party-list/party-labels';
import { PickerRecord, RecordPickerComponent } from './record-picker.component';

type Dialog = 'details' | 'status' | 'role' | 'user' | 'contact' | 'address' | 'relation';

interface Confirmation {
  title: string;
  message: string;
  action: string;
  done: string;
  request: Observable<unknown>;
}

const required = (value = '') => [value, [Validators.required, Validators.pattern(/\S/)]] as [string, any[]];

@Component({
  selector: 'app-party-detail',
  standalone: true,
  imports: [
    AvatarComponent,
    DatePipe,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    TabsComponent,
    DataTableComponent,
    ModalComponent,
    DrawerComponent,
    ConfirmDialogComponent,
    SkeletonComponent,
    IconComponent,
    LabelPipe,
    RecordPickerComponent,
    ActivityListComponent,
  ],
  template: `
    <div class="page">
      @if (party(); as p) {
        <app-page-header
          [title]="p.displayName"
          [breadcrumbs]="[{ label: 'People and organizations', url: '/party/people' }, { label: p.displayName }]"
        >
          <app-avatar lead [name]="p.displayName" [squared]="p.typeCode === 'ENTITY'" [size]="52" />
          <span meta class="flex flex-wrap items-center gap-3">
            <app-status-badge [status]="p.statusCode" [customLabel]="statusLabel(p.statusCode)" />
            <span class="ref">{{ p.referenceId }}</span>
          </span>
          @if (can.edit) {
            <button type="button" class="btn btn-secondary" (click)="openDetails(p)">Edit names</button>
          }
          @if (can.edit && can.staff) {
            <button type="button" class="btn btn-primary" (click)="openStatus(p)">Change status</button>
          }
        </app-page-header>

        <section class="panel panel-body" aria-label="Summary">
          <dl class="facts">
            <div>
              <dt>Type</dt>
              <dd>{{ typeLabel(p.typeCode) }}</dd>
            </div>
            <div>
              <dt>Legal name</dt>
              <dd>{{ p.legalName || 'Not recorded' }}</dd>
            </div>
            <div>
              <dt>Verification</dt>
              <dd>{{ kycLabel(p.kycStatus) }}</dd>
            </div>
            <div>
              <dt>Onboarding step</dt>
              <dd>{{ p.workflowStep | label }}</dd>
            </div>
            <div>
              <dt>Added</dt>
              <dd>{{ p.createdAt | date: 'd MMM y, HH:mm' }}</dd>
            </div>
            <div>
              <dt>Last changed</dt>
              <dd>{{ p.updatedAt | date: 'd MMM y, HH:mm' }}</dd>
            </div>
          </dl>
        </section>

        <app-tabs [tabs]="tabs()" [activeTab]="activeTab()" (tabChange)="onTabChange($event)" />

        @switch (activeTab()) {
          @case ('roles') {
            <app-data-table
              [columns]="roleColumns"
              [data]="p.roles ?? []"
              [showPagination]="false"
              emptyTitle="No roles yet"
              emptyDescription="Assign a role to say what this party does on the platform."
            >
              <div toolbar class="panel-head">
                <h2>Roles</h2>
                @if (can.roles) {
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="!assignableRoles().length"
                    (click)="openRole()"
                  >
                    Assign role
                  </button>
                }
              </div>
              <ng-template #cellTemplate let-val let-row="row" let-col="column">
                @switch (col.key) {
                  @case ('roleCode') {
                    <span class="cell-main">{{ val | label }}</span>
                  }
                  @case ('statusCode') {
                    <app-status-badge [status]="val" />
                  }
                  @case ('createdAt') {
                    <span class="nowrap">{{ val | date: 'd MMM y, HH:mm' }}</span>
                  }
                  @case ('actions') {
                    @if (row.activeCode === 'ACTV' && can.roles) {
                      <button
                        type="button"
                        class="btn-icon"
                        title="Revoke role"
                        [attr.aria-label]="'Revoke the ' + (row.roleCode | label) + ' role'"
                        (click)="revokeRole(row.roleCode)"
                      >
                        <app-icon name="ban" />
                      </button>
                    }
                  }
                }
              </ng-template>
            </app-data-table>
          }

          @case ('addresses') {
            <app-data-table
              [columns]="addressColumns"
              [data]="p.addresses ?? []"
              [showPagination]="false"
              emptyTitle="No addresses yet"
              emptyDescription="Add where this party lives, trades or receives goods."
            >
              <div toolbar class="panel-head">
                <h2>Addresses</h2>
                @if (can.edit) {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="openAddress()">Add address</button>
                }
              </div>
              <ng-template #cellTemplate let-val let-row="row" let-col="column">
                @switch (col.key) {
                  @case ('addressLine1') {
                    <span class="cell-main">{{ row.addressLine1 }}</span>
                    <span class="cell-sub">{{ addressRest(row) }}</span>
                  }
                  @case ('addressType') {
                    <span class="flex flex-wrap gap-1">
                      <span class="tag">{{ val | label }}</span>
                      @if (row.isPrimary) {
                        <span class="tag">Main</span>
                      }
                    </span>
                  }
                  @case ('statusCode') {
                    <app-status-badge [status]="val" />
                  }
                  @case ('actions') {
                    @if (row.activeCode === 'ACTV' && can.edit) {
                      <span class="flex justify-end">
                        <button
                          type="button"
                          class="btn-icon"
                          title="Edit"
                          [attr.aria-label]="'Edit ' + row.addressLine1"
                          (click)="openAddress(row)"
                        >
                          <app-icon name="edit" />
                        </button>
                        <button
                          type="button"
                          class="btn-icon"
                          title="Delete"
                          [attr.aria-label]="'Delete ' + row.addressLine1"
                          (click)="deleteAddress(row)"
                        >
                          <app-icon name="trash" />
                        </button>
                      </span>
                    }
                  }
                }
              </ng-template>
            </app-data-table>
          }

          @case ('contacts') {
            <app-data-table
              [columns]="contactColumns"
              [data]="p.contacts ?? []"
              [showPagination]="false"
              emptyTitle="No contacts yet"
              emptyDescription="Add an email address or phone number."
            >
              <div toolbar class="panel-head">
                <h2>Contacts</h2>
                @if (can.edit) {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="openContact()">Add contact</button>
                }
              </div>
              <ng-template #cellTemplate let-val let-row="row" let-col="column">
                @switch (col.key) {
                  @case ('contactValue') {
                    <span class="cell-main">{{ val }}</span>
                  }
                  @case ('contactType') {
                    <span class="flex flex-wrap gap-1">
                      <span class="tag">{{ val | label }}</span>
                      @if (row.isPrimary) {
                        <span class="tag">Main</span>
                      }
                    </span>
                  }
                  @case ('isVerified') {
                    @if (val) {
                      Yes
                    } @else {
                      <span class="text-muted">Not yet</span>
                    }
                  }
                  @case ('statusCode') {
                    <app-status-badge [status]="val" />
                  }
                  @case ('actions') {
                    @if (row.activeCode === 'ACTV' && can.edit) {
                      <span class="flex justify-end">
                        <button
                          type="button"
                          class="btn-icon"
                          title="Edit"
                          [attr.aria-label]="'Edit ' + row.contactValue"
                          (click)="openContact(row)"
                        >
                          <app-icon name="edit" />
                        </button>
                        <button
                          type="button"
                          class="btn-icon"
                          title="Delete"
                          [attr.aria-label]="'Delete ' + row.contactValue"
                          (click)="deleteContact(row)"
                        >
                          <app-icon name="trash" />
                        </button>
                      </span>
                    }
                  }
                }
              </ng-template>
            </app-data-table>
          }

          @case ('relationships') {
            @if (relationsError()) {
              <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
                <span>{{ relationsError() }}</span>
                <button type="button" class="btn btn-secondary btn-sm" (click)="loadRelations()">Try again</button>
              </div>
            } @else {
              <app-data-table
                [columns]="relationColumns"
                [data]="relations()"
                [loading]="relationsLoading()"
                [showPagination]="false"
                emptyTitle="No relationships yet"
                emptyDescription="Link this party to one it owns, supplies, manages or works with."
              >
                <div toolbar class="panel-head">
                  <h2>Relationships</h2>
                  @if (can.relate) {
                    <button type="button" class="btn btn-secondary btn-sm" (click)="openRelation()">
                      Add relationship
                    </button>
                  }
                </div>
                <ng-template #cellTemplate let-val let-row="row" let-col="column">
                  @switch (col.key) {
                    @case ('from') {
                      @if (row.fromPartyReferenceId === p.referenceId) {
                        <span class="cell-main">{{ row.fromPartyName }}</span>
                      } @else {
                        <a class="cell-main" [routerLink]="['/party/people', row.fromPartyReferenceId]">{{
                          row.fromPartyName || row.fromPartyReferenceId
                        }}</a>
                      }
                      <span class="cell-sub">{{ row.fromRoleCode | label }}</span>
                    }
                    @case ('relationCode') {
                      {{ val | label }}
                    }
                    @case ('to') {
                      @if (row.toPartyReferenceId === p.referenceId) {
                        <span class="cell-main">{{ row.toPartyName }}</span>
                      } @else {
                        <a class="cell-main" [routerLink]="['/party/people', row.toPartyReferenceId]">{{
                          row.toPartyName || row.toPartyReferenceId
                        }}</a>
                      }
                      <span class="cell-sub">{{ row.toRoleCode | label }}</span>
                    }
                    @case ('effectiveFrom') {
                      <span class="nowrap">{{ val | date: 'd MMM y' }}</span>
                      @if (row.effectiveTo) {
                        to {{ row.effectiveTo | date: 'd MMM y' }}
                      }
                    }
                    @case ('statusCode') {
                      <app-status-badge [status]="val" />
                    }
                  }
                </ng-template>
              </app-data-table>
            }
          }

          @case ('users') {
            <app-data-table
              [columns]="userColumns"
              [data]="p.users ?? []"
              [showPagination]="false"
              emptyTitle="No users yet"
              emptyDescription="Link a user so they can act for this party."
            >
              <div toolbar class="panel-head">
                <h2>Users</h2>
                @if (can.link) {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="openUser()">Link user</button>
                }
              </div>
              <ng-template #cellTemplate let-val let-row="row" let-col="column">
                @switch (col.key) {
                  @case ('username') {
                    <a class="cell-main" [routerLink]="['/admin/users', row.userReferenceId]">{{ userName(row) }}</a>
                    @if (row.userEmail) {
                      <span class="cell-sub">{{ row.userEmail }}</span>
                    } @else if (userName(row) !== row.userReferenceId) {
                      <span class="cell-sub ref">{{ row.userReferenceId }}</span>
                    }
                  }
                  @case ('relationCode') {
                    <span class="tag">{{ val | label }}</span>
                  }
                  @case ('statusCode') {
                    <app-status-badge [status]="val" />
                  }
                  @case ('actions') {
                    @if (row.activeCode === 'ACTV' && can.unlink) {
                      <button
                        type="button"
                        class="btn-icon"
                        title="Unlink user"
                        [attr.aria-label]="'Unlink ' + userName(row)"
                        (click)="unassociateUser(row)"
                      >
                        <app-icon name="unlink" />
                      </button>
                    }
                  }
                }
              </ng-template>
            </app-data-table>
          }

          @case ('activity') {
            <app-activity-list [filters]="activityFilters()" emptyText="What they do, and what is changed about them, appears here." />
          }

          @case ('history') {
            @if (historyError()) {
              <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
                <span>{{ historyError() }}</span>
                <button type="button" class="btn btn-secondary btn-sm" (click)="loadHistory()">Try again</button>
              </div>
            } @else {
              <app-data-table
                [columns]="historyColumns"
                [data]="history()"
                [loading]="historyLoading()"
                [page]="historyPage()"
                [size]="historySize()"
                [totalElements]="historyTotal()"
                [totalPages]="historyPages()"
                emptyTitle="No history yet"
                emptyDescription="Changes to this party are listed here."
                (pageChange)="historyPage.set($event); loadHistory()"
                (sizeChange)="historySize.set($event); historyPage.set(0); loadHistory()"
              >
                <ng-template #cellTemplate let-val let-row="row" let-col="column">
                  @switch (col.key) {
                    @case ('eventName') {
                      <span class="cell-main">{{ val }}</span>
                      <span class="cell-sub">{{ row.eventType | label }}</span>
                    }
                    @case ('changedFields') {
                      {{ changedFields(val) }}
                    }
                    @case ('actor') {
                      {{ val === 'SYSTEM' ? 'System' : val }}
                    }
                    @case ('source') {
                      {{ sourceLabel(val) }}
                    }
                    @case ('createdAt') {
                      <span class="nowrap">{{ val | date: 'd MMM y, HH:mm' }}</span>
                    }
                  }
                </ng-template>
              </app-data-table>
            }
          }
        }
      } @else if (loading()) {
        <app-skeleton width="280px" height="36px" />
        <div class="panel panel-body" aria-busy="true"><app-skeleton [lines]="4" height="24px" gap="16px" /></div>
      } @else {
        <app-page-header
          title="Party not available"
          [breadcrumbs]="[{ label: 'People and organizations', url: '/party/people' }, { label: refId }]"
        />
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ loadError() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="loadParty()">Try again</button>
        </div>
      }
    </div>

    <app-modal [isOpen]="dialog() === 'details'" title="Edit names" maxWidth="480px" (close)="closeDialog()">
      <form
        id="detailsForm"
        class="flex flex-col gap-5"
        [formGroup]="detailsForm"
        (ngSubmit)="saveDetails()"
        novalidate
      >
        <div class="form-group">
          <label for="displayName" class="form-label">Name<span class="required">*</span></label>
          <input
            id="displayName"
            class="form-control"
            maxlength="255"
            formControlName="displayName"
            [class.is-invalid]="invalid(detailsForm.controls.displayName)"
          />
          @if (invalid(detailsForm.controls.displayName)) {
            <span class="form-error">Enter a name of at least 2 characters.</span>
          }
        </div>
        <div class="form-group">
          <label for="legalName" class="form-label">Legal name</label>
          <input id="legalName" class="form-control" maxlength="255" formControlName="legalName" />
        </div>
      </form>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closeDialog()">Cancel</button>
        <button type="submit" form="detailsForm" class="btn btn-primary" [disabled]="submitting()">Save names</button>
      </ng-container>
    </app-modal>

    <app-modal [isOpen]="dialog() === 'status'" title="Change status" maxWidth="440px" (close)="closeDialog()">
      <div class="flex flex-col gap-5">
        <div class="form-group">
          <label for="statusSelect" class="form-label">Status</label>
          <select id="statusSelect" class="form-control form-select" [(ngModel)]="newStatus">
            @for (status of statuses; track status.value) {
              <option [value]="status.value">{{ status.label }}</option>
            }
          </select>
          @if (newStatus === 'TERMINATED') {
            <span class="form-hint">Terminating also marks the record as inactive.</span>
          }
        </div>
        <div class="form-group">
          <label for="statusReason" class="form-label">Reason</label>
          <textarea id="statusReason" class="form-control" rows="3" [(ngModel)]="statusReason"></textarea>
          <span class="form-hint">Kept in the party's history.</span>
        </div>
      </div>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closeDialog()">Cancel</button>
        <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="saveStatus()">
          Change status
        </button>
      </ng-container>
    </app-modal>

    <app-modal [isOpen]="dialog() === 'role'" title="Assign role" maxWidth="440px" (close)="closeDialog()">
      <div class="form-group">
        <label for="roleSelect" class="form-label">Role</label>
        <select id="roleSelect" class="form-control form-select" [(ngModel)]="newRole">
          @for (role of assignableRoles(); track role.value) {
            <option [value]="role.value">{{ role.label }}</option>
          }
        </select>
      </div>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closeDialog()">Cancel</button>
        <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="saveRole()">
          Assign role
        </button>
      </ng-container>
    </app-modal>

    <app-modal [isOpen]="dialog() === 'user'" title="Link user" maxWidth="480px" (close)="closeDialog()">
      <div class="flex flex-col gap-5">
        <div class="form-group">
          <app-record-picker
            label="User"
            placeholder="Username, email or reference"
            [search]="findUsers"
            (picked)="pickedUser.set($event); pickError.set(false)"
          />
          @if (pickError()) {
            <span class="form-error">Search for a user and choose one.</span>
          }
        </div>
        <div class="form-group">
          <label for="relationSelect" class="form-label">Connection to this party</label>
          <select id="relationSelect" class="form-control form-select" [(ngModel)]="newUserRelation">
            <option value="OWNER">Owner</option>
            <option value="ADMIN">Admin</option>
            <option value="MEMBER">Member</option>
            <option value="CONTACT">Contact</option>
          </select>
        </div>
      </div>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closeDialog()">Cancel</button>
        <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="saveUser()">Link user</button>
      </ng-container>
    </app-modal>

    <app-modal
      [isOpen]="dialog() === 'contact'"
      [title]="editingRef() ? 'Edit contact' : 'Add contact'"
      maxWidth="440px"
      (close)="closeDialog()"
    >
      <form
        id="contactForm"
        class="flex flex-col gap-5"
        [formGroup]="contactForm"
        (ngSubmit)="saveContact()"
        novalidate
      >
        <div class="form-group">
          <label for="contactType" class="form-label">Type</label>
          <select id="contactType" class="form-control form-select" formControlName="contactType">
            <option value="EMAIL">Email</option>
            <option value="MOBILE">Mobile</option>
            <option value="PHONE">Phone</option>
          </select>
        </div>
        <div class="form-group">
          <label for="contactValue" class="form-label"
            >{{ contactForm.value.contactType === 'EMAIL' ? 'Email address' : 'Number'
            }}<span class="required">*</span></label
          >
          <input
            id="contactValue"
            class="form-control"
            maxlength="255"
            formControlName="contactValue"
            [type]="contactForm.value.contactType === 'EMAIL' ? 'email' : 'tel'"
            [class.is-invalid]="contactForm.controls.contactValue.touched && !contactValid()"
          />
          @if (contactForm.controls.contactValue.touched && !contactValid()) {
            <span class="form-error">{{
              contactForm.value.contactType === 'EMAIL'
                ? 'Enter an email like name@example.com.'
                : 'Enter a number, with country code if it is abroad.'
            }}</span>
          }
        </div>
        <label class="choice">
          <input type="checkbox" formControlName="isPrimary" />
          <span>
            <span class="cell-main">Main contact</span>
            <span class="cell-sub">Replaces the current main contact of this type</span>
          </span>
        </label>
      </form>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closeDialog()">Cancel</button>
        <button type="submit" form="contactForm" class="btn btn-primary" [disabled]="submitting()">Save contact</button>
      </ng-container>
    </app-modal>

    <app-drawer
      [isOpen]="dialog() === 'address'"
      [title]="editingRef() ? 'Edit address' : 'Add address'"
      width="480px"
      (close)="closeDialog()"
    >
      <form id="addressForm" class="form-fields" [formGroup]="addressForm" (ngSubmit)="saveAddress()" novalidate>
        <div class="form-group field-wide">
          <label for="addressType" class="form-label">Type</label>
          <select id="addressType" class="form-control form-select" formControlName="addressType">
            <option value="BUSINESS">Business</option>
            <option value="REGISTERED">Registered</option>
            <option value="RESIDENTIAL">Residential</option>
            <option value="BILLING">Billing</option>
            <option value="SHIPPING">Shipping</option>
          </select>
        </div>
        <div class="form-group field-wide">
          <label for="addressLine1" class="form-label">Address line 1<span class="required">*</span></label>
          <input
            id="addressLine1"
            class="form-control"
            maxlength="255"
            formControlName="addressLine1"
            [class.is-invalid]="invalid(addressForm.controls.addressLine1)"
          />
          @if (invalid(addressForm.controls.addressLine1)) {
            <span class="form-error">Enter the street and number.</span>
          }
        </div>
        <div class="form-group field-wide">
          <label for="addressLine2" class="form-label">Address line 2</label>
          <input id="addressLine2" class="form-control" maxlength="255" formControlName="addressLine2" />
        </div>
        <div class="form-group">
          <label for="city" class="form-label">City<span class="required">*</span></label>
          <input
            id="city"
            class="form-control"
            maxlength="100"
            formControlName="city"
            [class.is-invalid]="invalid(addressForm.controls.city)"
          />
          @if (invalid(addressForm.controls.city)) {
            <span class="form-error">Enter the city.</span>
          }
        </div>
        <div class="form-group">
          <label for="state" class="form-label">State or province</label>
          <input id="state" class="form-control" maxlength="100" formControlName="state" />
        </div>
        <div class="form-group">
          <label for="postalCode" class="form-label">Postal code<span class="required">*</span></label>
          <input
            id="postalCode"
            class="form-control"
            maxlength="20"
            formControlName="postalCode"
            [class.is-invalid]="invalid(addressForm.controls.postalCode)"
          />
          @if (invalid(addressForm.controls.postalCode)) {
            <span class="form-error">Enter the postal code.</span>
          }
        </div>
        <div class="form-group">
          <label for="countryCode" class="form-label">Country code<span class="required">*</span></label>
          <input
            id="countryCode"
            class="form-control"
            maxlength="3"
            formControlName="countryCode"
            [class.is-invalid]="invalid(addressForm.controls.countryCode)"
          />
          @if (invalid(addressForm.controls.countryCode)) {
            <span class="form-error">Enter 2 or 3 letters, such as US.</span>
          } @else {
            <span class="form-hint">2 or 3 letters, such as US</span>
          }
        </div>
        <label class="choice field-wide">
          <input type="checkbox" formControlName="isPrimary" />
          <span>
            <span class="cell-main">Main address</span>
            <span class="cell-sub">Replaces the current main address of this type</span>
          </span>
        </label>
      </form>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closeDialog()">Cancel</button>
        <button type="submit" form="addressForm" class="btn btn-primary" [disabled]="submitting()">Save address</button>
      </ng-container>
    </app-drawer>

    <app-drawer [isOpen]="dialog() === 'relation'" title="Add relationship" width="480px" (close)="closeDialog()">
      @if (activeRoles().length) {
        <div class="flex flex-col gap-5">
          <div class="form-group">
            <label for="fromRole" class="form-label">{{ party()?.displayName }} acts as</label>
            <select id="fromRole" class="form-control form-select" [(ngModel)]="relFromRole">
              @for (role of activeRoles(); track role) {
                <option [value]="role">{{ role | label }}</option>
              }
            </select>
          </div>
          <div class="form-group">
            <label for="relationCode" class="form-label">Relationship</label>
            <select id="relationCode" class="form-control form-select" [(ngModel)]="relCode">
              <option value="OWNS">Owns</option>
              <option value="SUBSIDIARY_OF">Is a subsidiary of</option>
              <option value="MANAGES">Manages</option>
              <option value="REPRESENTS">Represents</option>
              <option value="PARTNERS_WITH">Partners with</option>
              <option value="SUPPLIES">Supplies</option>
            </select>
          </div>
          <div class="form-group">
            <app-record-picker
              label="Other party"
              placeholder="Name, legal name or reference"
              [search]="findParties"
              (picked)="onPartyPicked($event)"
            />
            @if (pickError()) {
              <span class="form-error">Search for a party and choose one.</span>
            }
          </div>
          @if (pickedParty(); as other) {
            @if (targetRoles().length) {
              <div class="form-group">
                <label for="toRole" class="form-label">{{ other.name }} acts as</label>
                <select id="toRole" class="form-control form-select" [(ngModel)]="relToRole">
                  @for (role of targetRoles(); track role) {
                    <option [value]="role">{{ role | label }}</option>
                  }
                </select>
              </div>
            } @else {
              <div class="notice notice-warning">{{ other.name }} has no active role. Assign one there first.</div>
            }
          }
        </div>
      } @else {
        <div class="notice notice-warning">
          A relationship links two roles. Assign a role to {{ party()?.displayName }} first.
        </div>
      }
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closeDialog()">Cancel</button>
        @if (activeRoles().length) {
          <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="saveRelation()">
            Add relationship
          </button>
        }
      </ng-container>
    </app-drawer>

    <app-confirm-dialog
      [isOpen]="!!confirmation()"
      [title]="confirmation()?.title ?? ''"
      [message]="confirmation()?.message ?? ''"
      [confirmText]="confirmation()?.action ?? ''"
      [isDanger]="true"
      [loading]="submitting()"
      (confirm)="runConfirmed()"
      (cancel)="confirmation.set(null)"
    />
  `,
  styles: [
    `
      .nowrap {
        white-space: nowrap;
      }
      .cell-main {
        min-width: 150px;
      }
      .facts {
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      }
    `,
  ],
})
export class PartyDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly auth = inject(AuthService);
  /** Hides what the server would refuse. Relating parties and linking users mean searching everyone, so those are for staff. */
  readonly can = {
    staff: this.auth.hasPermission('PARTY_ALL'),
    activity: this.auth.hasPermission('ACTIVITY_READ'),
    edit: this.auth.hasPermission('PARTY_UPDATE'),
    roles: this.auth.hasPermission('PARTY_ROLE_ASSIGN') && this.auth.hasPermission('PARTY_ALL'),
    relate: this.auth.hasPermission('PARTY_RELATION_CREATE') && this.auth.hasPermission('PARTY_ALL'),
    link: this.auth.hasPermission('PARTY_USER_CREATE') && this.auth.hasPermission('PARTY_ALL'),
    unlink: this.auth.hasPermission('PARTY_USER_CREATE'),
  };
  private readonly partyService = inject(PartyService);
  private readonly userService = inject(UserService);
  private readonly notification = inject(NotificationService);

  readonly statuses = PARTY_STATUSES;
  readonly statusLabel = statusLabel;
  readonly typeLabel = typeLabel;
  readonly kycLabel = kycLabel;

  readonly party = signal<Party | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly submitting = signal(false);
  readonly activeTab = signal('roles');
  refId = '';

  readonly relations = signal<PartyRelation[]>([]);
  readonly relationsLoading = signal(true);
  readonly relationsError = signal('');

  readonly history = signal<PartyAudit[]>([]);
  readonly historyLoading = signal(true);
  readonly historyError = signal('');
  readonly historyPage = signal(0);
  readonly historySize = signal(20);
  readonly historyTotal = signal(0);
  readonly historyPages = signal(0);

  /** An organization acts through its members, and that is recorded under the organization. A person acts through a login of their own. */
  readonly activityFilters = computed<ActivityFilter[]>(() => {
    const p = this.party();
    if (!p) return [];
    const logins = p.typeCode === 'PERSON' ? (p.users ?? []).filter((u) => u.activeCode === 'ACTV' && u.username) : [];
    return [{ organizationReferenceId: p.referenceId }, ...logins.map((u) => ({ actor: u.username }))];
  });

  readonly tabs = computed<TabItem[]>(() => {
    const p = this.party();
    return [
      { id: 'roles', label: 'Roles', count: p?.roles?.length ?? 0 },
      { id: 'addresses', label: 'Addresses', count: p?.addresses?.length ?? 0 },
      { id: 'contacts', label: 'Contacts', count: p?.contacts?.length ?? 0 },
      {
        id: 'relationships',
        label: 'Relationships',
        count: this.relationsLoading() || this.relationsError() ? undefined : this.relations().length,
      },
      { id: 'users', label: 'Users', count: p?.users?.length ?? 0 },
      ...(this.can.activity ? [{ id: 'activity', label: 'Activity' }] : []),
      { id: 'history', label: 'History' },
    ];
  });

  readonly activeRoles = computed(() =>
    (this.party()?.roles ?? []).filter((r) => r.activeCode === 'ACTV').map((r) => r.roleCode as string),
  );
  readonly assignableRoles = computed(() => PARTY_ROLES.filter((r) => !this.activeRoles().includes(r.value)));

  private readonly status: TableColumn = { key: 'statusCode', label: 'Status', width: '130px' };
  private readonly actions: TableColumn = { key: 'actions', label: '', width: '104px', align: 'right' };
  readonly roleColumns: TableColumn[] = [
    { key: 'roleCode', label: 'Role' },
    this.status,
    { key: 'createdAt', label: 'Assigned', width: '180px' },
    this.actions,
  ];
  readonly addressColumns: TableColumn[] = [
    { key: 'addressLine1', label: 'Address' },
    { key: 'addressType', label: 'Type', width: '200px' },
    this.status,
    this.actions,
  ];
  readonly contactColumns: TableColumn[] = [
    { key: 'contactValue', label: 'Contact' },
    { key: 'contactType', label: 'Type', width: '160px' },
    { key: 'isVerified', label: 'Verified', width: '110px' },
    this.status,
    this.actions,
  ];
  readonly relationColumns: TableColumn[] = [
    { key: 'from', label: 'From' },
    { key: 'relationCode', label: 'Relationship', width: '180px' },
    { key: 'to', label: 'To' },
    { key: 'effectiveFrom', label: 'Since', width: '200px' },
    this.status,
  ];
  readonly userColumns: TableColumn[] = [
    { key: 'username', label: 'User' },
    { key: 'relationCode', label: 'Connection', width: '140px' },
    this.status,
    this.actions,
  ];
  readonly historyColumns: TableColumn[] = [
    { key: 'eventName', label: 'Change' },
    { key: 'changedFields', label: 'Fields' },
    { key: 'actor', label: 'By', width: '140px' },
    { key: 'source', label: 'Made through', width: '140px' },
    { key: 'createdAt', label: 'When', width: '170px' },
  ];

  readonly dialog = signal<Dialog | null>(null);
  readonly confirmation = signal<Confirmation | null>(null);
  /** Reference of the address or contact being edited; empty when adding. */
  readonly editingRef = signal('');
  readonly pickError = signal(false);

  readonly detailsForm = this.fb.group({
    displayName: ['', [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]],
    legalName: [''],
  });
  readonly contactForm = this.fb.group({
    contactType: ['EMAIL' as ContactType],
    contactValue: [''],
    isPrimary: [false],
  });
  readonly addressForm = this.fb.group({
    addressType: ['BUSINESS' as AddressType],
    addressLine1: required(),
    addressLine2: [''],
    city: required(),
    state: [''],
    postalCode: required(),
    countryCode: ['US', [Validators.required, Validators.pattern(/^[A-Za-z]{2,3}$/)]],
    isPrimary: [false],
  });

  newStatus = 'ACTIVE';
  statusReason = '';
  newRole = '';
  newUserRelation = 'ADMIN';
  readonly pickedUser = signal<PickerRecord | null>(null);

  relFromRole = '';
  relCode = 'OWNS';
  relToRole = '';
  readonly pickedParty = signal<PickerRecord | null>(null);
  readonly targetRoles = signal<string[]>([]);
  private foundRoles: Record<string, string[]> = {};

  readonly findUsers = (term: string): Observable<PickerRecord[]> =>
    this.userService
      .searchUsers({ searchText: term, page: 0, size: 5 })
      .pipe(
        map((res) => (res.data?.items ?? []).map((u) => ({ id: u.referenceId, name: u.username, detail: u.email }))),
      );

  readonly findParties = (term: string): Observable<PickerRecord[]> =>
    this.partyService.searchParties({ query: term, page: 0, size: 6 }).pipe(
      map((res) => {
        const found = (res.data?.items ?? res.data?.content ?? [])
          .filter((p) => p.referenceId !== this.refId)
          .slice(0, 5);
        this.foundRoles = Object.fromEntries(found.map((p) => [p.referenceId, p.roleCodes ?? []]));
        return found.map((p) => ({
          id: p.referenceId,
          name: p.displayName,
          detail: `${typeLabel(p.typeCode)}, ${p.referenceId}`,
        }));
      }),
    );

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.refId = params.get('id') || '';
      this.party.set(null);
      this.relations.set([]);
      this.activeTab.set('roles');
      this.historyPage.set(0);
      this.closeDialog();
      if (this.refId) this.loadParty();
    });
  }

  /** Keeps the page in place when refreshing after a change. */
  loadParty(): void {
    const ref = this.refId;
    this.loading.set(true);
    this.partyService.getPartyDetail(ref).subscribe({
      next: (res) => {
        if (ref !== this.refId) return;
        this.party.set(res.data ?? null);
        this.loadError.set(res.data ? '' : `Nothing is recorded under ${ref}.`);
        this.loading.set(false);
      },
      error: (err) => {
        if (ref !== this.refId) return;
        this.loading.set(false);
        const message = err?.error?.message || 'The party could not be loaded.';
        this.loadError.set(message);
        if (this.party()) this.notification.error(message);
      },
    });
    this.loadRelations();
    if (this.activeTab() === 'history') this.loadHistory();
  }

  onTabChange(tab: string): void {
    this.activeTab.set(tab);
    if (tab === 'history') this.loadHistory();
    if (tab === 'relationships') this.loadRelations();
  }

  loadRelations(): void {
    const ref = this.refId;
    this.relationsLoading.set(!this.relations().length);
    this.partyService.searchRelations({ partyReferenceId: ref, page: 0, size: 50 }).subscribe({
      next: (res) => {
        if (ref !== this.refId) return;
        this.relations.set(res.data?.items || res.data?.content || []);
        this.relationsError.set('');
        this.relationsLoading.set(false);
      },
      error: (err) => {
        if (ref !== this.refId) return;
        this.relationsError.set(err?.error?.message || 'The relationships could not be loaded.');
        this.relationsLoading.set(false);
      },
    });
  }

  loadHistory(): void {
    this.historyLoading.set(true);
    this.partyService
      .searchAudit({ partyReferenceId: this.refId, page: this.historyPage(), size: this.historySize() })
      .subscribe({
        next: (res) => {
          this.history.set(res.data?.items || res.data?.content || []);
          this.historyTotal.set(res.data?.totalElements ?? 0);
          this.historyPages.set(res.data?.totalPages ?? 0);
          this.historyError.set('');
          this.historyLoading.set(false);
        },
        error: (err) => {
          this.historyError.set(err?.error?.message || 'The history could not be loaded.');
          this.historyLoading.set(false);
        },
      });
  }

  // Display helpers

  addressRest(a: PartyAddress): string {
    return [a.addressLine2, a.city, [a.state, a.postalCode].filter(Boolean).join(' '), a.countryCode]
      .filter(Boolean)
      .join(', ');
  }

  /** The party service invents "user_<reference>" when it only knows the reference. */
  userName(u: { username?: string; userReferenceId: string }): string {
    return u.username && u.username !== `user_${u.userReferenceId}` ? u.username : u.userReferenceId;
  }

  changedFields(raw?: string): string {
    if (!raw) return '';
    let fields: string[];
    try {
      fields = [JSON.parse(raw)].flat();
    } catch {
      fields = raw.split(',');
    }
    const text = fields
      .map((f) =>
        f === 'all'
          ? 'all fields'
          : f
              .replace(/([A-Z])/g, ' $1')
              .replace(/ code$/i, '')
              .toLowerCase()
              .trim(),
      )
      .join(', ');
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  sourceLabel(source?: string): string {
    if (source === 'REST_API') return 'This app or API';
    if (source === 'MIGRATION') return 'Data import';
    return source ?? '';
  }

  invalid(control: AbstractControl): boolean {
    return control.touched && control.invalid;
  }

  contactValid(): boolean {
    const { contactType, contactValue } = this.contactForm.getRawValue();
    const value = contactValue.trim();
    return contactType === 'EMAIL' ? /^[^\s@]+@[^\s@]+$/.test(value) : !!value;
  }

  // Dialogs

  closeDialog(): void {
    this.dialog.set(null);
  }

  openDetails(p: Party): void {
    this.detailsForm.reset({ displayName: p.displayName, legalName: p.legalName ?? '' });
    this.dialog.set('details');
  }

  openStatus(p: Party): void {
    this.newStatus = p.statusCode;
    this.statusReason = '';
    this.dialog.set('status');
  }

  openRole(): void {
    this.newRole = this.assignableRoles()[0]?.value ?? '';
    this.dialog.set('role');
  }

  openUser(): void {
    this.pickedUser.set(null);
    this.pickError.set(false);
    this.newUserRelation = 'ADMIN';
    this.dialog.set('user');
  }

  openContact(contact?: PartyContact): void {
    this.editingRef.set(contact?.referenceId ?? '');
    this.contactForm.reset({
      contactType: contact?.contactType ?? 'EMAIL',
      contactValue: contact?.contactValue ?? '',
      isPrimary: contact?.isPrimary ?? false,
    });
    this.dialog.set('contact');
  }

  openAddress(address?: PartyAddress): void {
    this.editingRef.set(address?.referenceId ?? '');
    this.addressForm.reset({
      addressType: address?.addressType ?? 'BUSINESS',
      addressLine1: address?.addressLine1 ?? '',
      addressLine2: address?.addressLine2 ?? '',
      city: address?.city ?? '',
      state: address?.state ?? '',
      postalCode: address?.postalCode ?? '',
      countryCode: address?.countryCode ?? 'US',
      isPrimary: address?.isPrimary ?? false,
    });
    this.dialog.set('address');
  }

  openRelation(): void {
    this.relFromRole = this.activeRoles()[0] ?? '';
    this.relCode = 'OWNS';
    this.onPartyPicked(null);
    this.dialog.set('relation');
  }

  onPartyPicked(party: PickerRecord | null): void {
    this.pickedParty.set(party);
    this.pickError.set(false);
    this.targetRoles.set(party ? (this.foundRoles[party.id] ?? []) : []);
    this.relToRole = this.targetRoles()[0] ?? '';
  }

  // Saving

  private save(request: Observable<unknown>, title: string, message: string): void {
    this.submitting.set(true);
    request.subscribe({
      next: () => {
        this.submitting.set(false);
        this.closeDialog();
        this.confirmation.set(null);
        this.notification.success(message, title);
        this.loadParty();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err?.error?.message || 'The change could not be saved');
      },
    });
  }

  saveDetails(): void {
    const p = this.party();
    if (!p) return;
    if (this.detailsForm.invalid) {
      this.detailsForm.markAllAsTouched();
      return;
    }
    const { displayName, legalName } = this.detailsForm.getRawValue();
    this.save(
      this.partyService.updateParty({
        referenceId: p.referenceId,
        displayName: displayName.trim(),
        legalName: legalName.trim(),
        version: p.version,
      }),
      'Names saved',
      displayName.trim(),
    );
  }

  saveStatus(): void {
    const p = this.party();
    if (!p) return;
    this.save(
      this.partyService.updateStatus({
        referenceId: p.referenceId,
        statusCode: this.newStatus,
        reason: this.statusReason,
        version: p.version,
      }),
      'Status changed',
      `${p.displayName} is now: ${statusLabel(this.newStatus)}`,
    );
  }

  saveRole(): void {
    if (!this.newRole) return;
    const role = PARTY_ROLES.find((r) => r.value === this.newRole)?.label;
    this.save(
      this.partyService.assignRole({ partyReferenceId: this.refId, roleCode: this.newRole }),
      'Role assigned',
      `${role} added to ${this.party()?.displayName}`,
    );
  }

  saveUser(): void {
    const user = this.pickedUser();
    if (!user) {
      this.pickError.set(true);
      return;
    }
    this.save(
      this.partyService.associateUser({
        partyReferenceId: this.refId,
        userReferenceId: user.id,
        relationCode: this.newUserRelation,
      }),
      'User linked',
      `${user.name} is linked to ${this.party()?.displayName}`,
    );
  }

  saveContact(): void {
    if (!this.contactValid()) {
      this.contactForm.markAllAsTouched();
      return;
    }
    const value = this.contactForm.getRawValue();
    this.save(
      this.partyService.saveContact({
        referenceId: this.editingRef() || undefined,
        partyReferenceId: this.refId,
        ...value,
        contactValue: value.contactValue.trim(),
      }),
      'Contact saved',
      value.contactValue.trim(),
    );
  }

  saveAddress(): void {
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }
    const value = this.addressForm.getRawValue();
    this.save(
      this.partyService.saveAddress({
        ...value,
        referenceId: this.editingRef() || undefined,
        partyReferenceId: this.refId,
        addressLine2: value.addressLine2 || undefined,
        state: value.state || undefined,
        countryCode: value.countryCode.toUpperCase(),
      }),
      'Address saved',
      value.addressLine1,
    );
  }

  saveRelation(): void {
    const other = this.pickedParty();
    if (!other) {
      this.pickError.set(true);
      return;
    }
    if (!this.relToRole) return;
    this.save(
      this.partyService.createRelation({
        fromPartyReferenceId: this.refId,
        fromRoleCode: this.relFromRole,
        toPartyReferenceId: other.id,
        toRoleCode: this.relToRole,
        relationCode: this.relCode,
      }),
      'Relationship added',
      `${this.party()?.displayName} is linked to ${other.name}`,
    );
  }

  // Removing, always after a confirmation

  revokeRole(roleCode: string): void {
    const role = PARTY_ROLES.find((r) => r.value === roleCode)?.label ?? 'Platform';
    this.confirmation.set({
      title: 'Revoke role',
      message: `${this.party()?.displayName} will no longer be a ${role.toLowerCase()}. You can assign the role again later.`,
      action: 'Revoke role',
      done: 'Role revoked',
      request: this.partyService.revokeRole({ partyReferenceId: this.refId, roleCode }),
    });
  }

  unassociateUser(user: { username?: string; userReferenceId: string; relationCode: string }): void {
    this.confirmation.set({
      title: 'Unlink user',
      message: `${this.userName(user)} will no longer be able to act for ${this.party()?.displayName}.`,
      action: 'Unlink user',
      done: 'User unlinked',
      request: this.partyService.unassociateUser({
        partyReferenceId: this.refId,
        userReferenceId: user.userReferenceId,
        relationCode: user.relationCode,
      }),
    });
  }

  deleteContact(contact: PartyContact): void {
    this.confirmation.set({
      title: 'Delete contact',
      message: `Delete ${contact.contactValue}?`,
      action: 'Delete contact',
      done: 'Contact deleted',
      request: this.partyService.deleteContact(contact.referenceId),
    });
  }

  deleteAddress(address: PartyAddress): void {
    this.confirmation.set({
      title: 'Delete address',
      message: `Delete ${address.addressLine1}, ${address.city}?`,
      action: 'Delete address',
      done: 'Address deleted',
      request: this.partyService.deleteAddress(address.referenceId),
    });
  }

  runConfirmed(): void {
    const c = this.confirmation();
    if (c) this.save(c.request, c.done, this.party()?.displayName ?? '');
  }
}
