import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { RoleService } from '../../../core/services/role.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RoleResponse } from '../../../core/models/identity.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-user-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, PageHeaderComponent, StatusBadgeComponent],
  template: `
    <div class="user-create-page animate-fade-in">
      <app-page-header
        title="Create New User"
        subtitle="Provision a platform user account with credentials and role-based permissions"
        [breadcrumbs]="[
          { label: 'Dashboard', url: '/dashboard' },
          { label: 'Users', url: '/users' },
          { label: 'Create' }
        ]"
      >
        <a routerLink="/users" class="btn btn-secondary">Cancel</a>
      </app-page-header>

      <!-- Step Indicator Bar -->
      <div class="surface-card wizard-steps-container">
        <div class="step-item" [class.active]="currentStep() === 1" [class.completed]="currentStep() > 1">
          <div class="step-bubble">1</div>
          <span class="step-label">Basic Information</span>
        </div>
        <div class="step-line" [class.filled]="currentStep() > 1"></div>

        <div class="step-item" [class.active]="currentStep() === 2" [class.completed]="currentStep() > 2">
          <div class="step-bubble">2</div>
          <span class="step-label">Account Details</span>
        </div>
        <div class="step-line" [class.filled]="currentStep() > 2"></div>

        <div class="step-item" [class.active]="currentStep() === 3" [class.completed]="currentStep() > 3">
          <div class="step-bubble">3</div>
          <span class="step-label">Assign Roles</span>
        </div>
        <div class="step-line" [class.filled]="currentStep() > 3"></div>

        <div class="step-item" [class.active]="currentStep() === 4">
          <div class="step-bubble">4</div>
          <span class="step-label">Review & Submit</span>
        </div>
      </div>

      <!-- Wizard Form Body -->
      <div class="surface-card wizard-body">
        <form [formGroup]="userForm" (ngSubmit)="onSubmit()">
          <!-- STEP 1: Basic Information -->
          @if (currentStep() === 1) {
            <div class="step-content animate-fade-in">
              <h3 class="step-title">Basic Information</h3>
              <p class="step-desc">Enter the public username and registered primary email address for the user.</p>

              <div class="form-grid">
                <div class="form-group">
                  <label for="username" class="form-label">
                    Username
                    <span class="required">*</span>
                  </label>
                  <input
                    id="username"
                    type="text"
                    class="form-control"
                    placeholder="e.g. jsmith or admin_ops"
                    formControlName="username"
                    [class.is-invalid]="f['username'].touched && f['username'].invalid"
                  />
                  @if (f['username'].touched && f['username'].errors?.['required']) {
                    <span class="form-error">Username is required</span>
                  }
                  @if (f['username'].touched && f['username'].errors?.['minlength']) {
                    <span class="form-error">Minimum 3 characters required</span>
                  }
                  <span class="form-hint">Used for signing in and identity audit trails.</span>
                </div>

                <div class="form-group">
                  <label for="email" class="form-label">
                    Email Address
                    <span class="required">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    class="form-control"
                    placeholder="e.g. user@ecommerce.com"
                    formControlName="email"
                    [class.is-invalid]="f['email'].touched && f['email'].invalid"
                  />
                  @if (f['email'].touched && f['email'].errors?.['required']) {
                    <span class="form-error">Email is required</span>
                  }
                  @if (f['email'].touched && f['email'].errors?.['email']) {
                    <span class="form-error">Enter a valid email address</span>
                  }
                  <span class="form-hint">Used for password resets and notification delivery.</span>
                </div>
              </div>
            </div>
          }

          <!-- STEP 2: Account Details -->
          @if (currentStep() === 2) {
            <div class="step-content animate-fade-in">
              <h3 class="step-title">Account Credentials & Verification</h3>
              <p class="step-desc">Configure the initial account password and verification status.</p>

              <div class="form-grid">
                <div class="form-group">
                  <label for="password" class="form-label">
                    Password
                    <span class="required">*</span>
                  </label>
                  <input
                    id="password"
                    type="password"
                    class="form-control"
                    placeholder="Minimum 8 characters"
                    formControlName="password"
                    [class.is-invalid]="f['password'].touched && f['password'].invalid"
                  />
                  @if (f['password'].touched && f['password'].errors?.['required']) {
                    <span class="form-error">Password is required</span>
                  }
                  @if (f['password'].touched && f['password'].errors?.['minlength']) {
                    <span class="form-error">Password must be at least 8 characters</span>
                  }
                </div>

                <div class="form-group">
                  <label for="confirmPassword" class="form-label">
                    Confirm Password
                    <span class="required">*</span>
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    class="form-control"
                    placeholder="Repeat password"
                    formControlName="confirmPassword"
                    [class.is-invalid]="userForm.hasError('mismatch') && f['confirmPassword'].touched"
                  />
                  @if (userForm.hasError('mismatch') && f['confirmPassword'].touched) {
                    <span class="form-error">Passwords do not match</span>
                  }
                </div>
              </div>

              <div class="checkbox-option">
                <label class="custom-checkbox">
                  <input type="checkbox" formControlName="emailVerified" />
                  <div>
                    <span class="font-medium">Mark Email as Pre-Verified</span>
                    <p class="text-muted" style="font-size: 12px; margin: 0;">
                      Allows immediate access without requiring email verification token dispatch.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          }

          <!-- STEP 3: Assign Roles -->
          @if (currentStep() === 3) {
            <div class="step-content animate-fade-in">
              <h3 class="step-title">Assign Roles</h3>
              <p class="step-desc">Select one or more platform roles to grant access permissions.</p>

              <div class="roles-selection-grid">
                @for (role of availableRoles(); track role.roleCode) {
                  <label class="role-card-option" [class.selected]="isRoleSelected(role.roleCode)">
                    <input
                      type="checkbox"
                      [checked]="isRoleSelected(role.roleCode)"
                      (change)="toggleRole(role.roleCode)"
                    />
                    <div class="role-card-info">
                      <div class="role-card-header">
                        <span class="role-card-name">{{ role.roleName }}</span>
                        <code class="font-mono role-card-code">{{ role.roleCode }}</code>
                      </div>
                      <p class="role-card-desc">{{ role.description || 'No description provided' }}</p>
                    </div>
                  </label>
                }
              </div>
            </div>
          }

          <!-- STEP 4: Review & Submit -->
          @if (currentStep() === 4) {
            <div class="step-content animate-fade-in">
              <h3 class="step-title">Review & Confirmation</h3>
              <p class="step-desc">Verify the provision details before dispatching to Identity Service.</p>

              <div class="review-box">
                <div class="review-row">
                  <span class="review-label">Username:</span>
                  <span class="review-value font-medium">{{ userForm.value.username }}</span>
                </div>
                <div class="review-row">
                  <span class="review-label">Email:</span>
                  <span class="review-value">{{ userForm.value.email }}</span>
                </div>
                <div class="review-row">
                  <span class="review-label">Email Verified:</span>
                  <span class="review-value">
                    <app-status-badge [status]="userForm.value.emailVerified ? 'ACTIVE' : 'INACTIVE'" [customLabel]="userForm.value.emailVerified ? 'VERIFIED' : 'UNVERIFIED'"></app-status-badge>
                  </span>
                </div>
                <div class="review-row">
                  <span class="review-label">Selected Roles:</span>
                  <div class="review-roles">
                    @if (selectedRoles().length > 0) {
                      @for (r of selectedRoles(); track r) {
                        <span class="role-pill">{{ r }}</span>
                      }
                    } @else {
                      <span class="text-muted">None (Will have basic read-only access)</span>
                    }
                  </div>
                </div>
              </div>
            </div>
          }

          <!-- Wizard Actions Footer -->
          <div class="wizard-footer">
            @if (currentStep() > 1) {
              <button type="button" class="btn btn-secondary" (click)="prevStep()" [disabled]="submitting()">
                ← Back
              </button>
            } @else {
              <div></div>
            }

            <div class="wizard-right-actions">
              <a routerLink="/users" class="btn btn-ghost" [class.disabled]="submitting()">Cancel</a>

              @if (currentStep() < 4) {
                <button type="button" class="btn btn-primary" (click)="nextStep()">
                  Next Step →
                </button>
              } @else {
                <button type="submit" class="btn btn-primary btn-lg" [disabled]="submitting()">
                  @if (submitting()) {
                    <span class="spinner"></span>
                    Provisioning User...
                  } @else {
                    Create User Account
                  }
                </button>
              }
            </div>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .user-create-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      max-width: 800px;
      margin: 0 auto;
    }

    .wizard-steps-container {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-4) var(--space-6);
    }

    .step-item {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      opacity: 0.5;
      transition: all var(--transition-fast);

      &.active {
        opacity: 1;
        .step-bubble {
          background-color: var(--color-primary);
          color: #ffffff;
        }
        .step-label {
          color: var(--text-primary);
          font-weight: var(--font-weight-semibold);
        }
      }

      &.completed {
        opacity: 1;
        .step-bubble {
          background-color: var(--color-success);
          color: #ffffff;
        }
      }
    }

    .step-bubble {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background-color: var(--bg-inset);
      border: 1px solid var(--border-default);
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
    }

    .step-label {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);

      @media (max-width: 640px) {
        display: none;
      }
    }

    .step-line {
      flex: 1;
      height: 2px;
      background-color: var(--border-default);
      margin: 0 var(--space-2);

      &.filled {
        background-color: var(--color-success);
      }
    }

    .wizard-body {
      padding: var(--space-8);
    }

    .step-title {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin-bottom: var(--space-1);
    }

    .step-desc {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      margin-bottom: var(--space-6);
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: var(--space-4);

      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }

    .checkbox-option {
      margin-top: var(--space-4);
    }

    .custom-checkbox {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      cursor: pointer;
    }

    .roles-selection-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-3);
      max-height: 380px;
      overflow-y: auto;
    }

    .role-card-option {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-4);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-lg);
      cursor: pointer;
      background-color: var(--bg-surface);
      transition: all var(--transition-fast);

      &:hover {
        border-color: var(--color-primary-border);
      }

      &.selected {
        border-color: var(--color-primary);
        background-color: var(--color-primary-light);
      }
    }

    .role-card-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .role-card-header {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .role-card-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .role-card-code {
      font-size: 11px;
      padding: 1px 6px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-inset);
      border: 1px solid var(--border-default);
    }

    .role-card-desc {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 0;
    }

    .review-box {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      background-color: var(--bg-inset);
      padding: var(--space-5);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-default);
    }

    .review-row {
      display: flex;
      align-items: center;
      gap: var(--space-4);
    }

    .review-label {
      width: 140px;
      font-size: var(--font-size-sm);
      color: var(--text-muted);
    }

    .review-value {
      font-size: var(--font-size-sm);
      color: var(--text-primary);
    }

    .review-roles {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .role-pill {
      font-size: 11px;
      background-color: var(--bg-surface);
      padding: 2px 8px;
      border-radius: var(--radius-full);
      border: 1px solid var(--border-default);
      color: var(--color-primary);
      font-weight: var(--font-weight-medium);
    }

    .wizard-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-top: 1px solid var(--border-subtle);
      padding-top: var(--space-6);
      margin-top: var(--space-8);
    }

    .wizard-right-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }
  `]
})
export class UserCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly roleService = inject(RoleService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly currentStep = signal<number>(1);
  readonly submitting = signal<boolean>(false);
  readonly availableRoles = signal<RoleResponse[]>([]);
  readonly selectedRoles = signal<string[]>([]);

  readonly userForm: FormGroup = this.fb.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
    emailVerified: [true]
  }, { validators: this.passwordMatchValidator });

  get f() {
    return this.userForm.controls;
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('confirmPassword')?.value ? null : { mismatch: true };
  }

  ngOnInit(): void {
    this.roleService.searchRoles({ size: 50 }).subscribe({
      next: (res) => {
        if (res.data?.items) {
          this.availableRoles.set(res.data.items);
        }
      }
    });
  }

  nextStep(): void {
    if (this.currentStep() === 1) {
      if (this.f['username'].invalid || this.f['email'].invalid) {
        this.f['username'].markAsTouched();
        this.f['email'].markAsTouched();
        return;
      }
    } else if (this.currentStep() === 2) {
      if (this.f['password'].invalid || this.f['confirmPassword'].invalid || this.userForm.hasError('mismatch')) {
        this.f['password'].markAsTouched();
        this.f['confirmPassword'].markAsTouched();
        return;
      }
    }
    this.currentStep.update(s => s + 1);
  }

  prevStep(): void {
    this.currentStep.update(s => Math.max(1, s - 1));
  }

  isRoleSelected(roleCode: string): boolean {
    return this.selectedRoles().includes(roleCode);
  }

  toggleRole(roleCode: string): void {
    this.selectedRoles.update(list => {
      if (list.includes(roleCode)) {
        return list.filter(r => r !== roleCode);
      } else {
        return [...list, roleCode];
      }
    });
  }

  onSubmit(): void {
    if (this.userForm.invalid) return;

    this.submitting.set(true);

    const { username, email, password, emailVerified } = this.userForm.value;

    this.userService.createUser({ username, email, password, emailVerified }).subscribe({
      next: (res) => {
        const createdUser = res.data;
        // If roles were selected, assign them sequentially
        const rolesToAssign = this.selectedRoles();
        if (rolesToAssign.length > 0 && createdUser?.referenceId) {
          rolesToAssign.forEach(roleCode => {
            this.userService.assignRole({ userReferenceId: createdUser.referenceId, roleCode }).subscribe();
          });
        }

        this.submitting.set(false);
        this.notificationService.success(`User ${username} created successfully!`);
        this.router.navigate(['/users']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.notificationService.error(err?.error?.message || 'Failed to create user');
      }
    });
  }
}
