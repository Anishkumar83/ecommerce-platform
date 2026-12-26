import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { catchError, concatMap, from, map, of, toArray } from 'rxjs';
import { RoleResponse } from '../../../core/models/identity.models';
import { NotificationService } from '../../../core/services/notification.service';
import { RoleService } from '../../../core/services/role.service';
import { UserService } from '../../../core/services/user.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  return group.get('password')?.value === group.get('confirmPassword')?.value ? null : { mismatch: true };
}

@Component({
  selector: 'app-user-create',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, PageHeaderComponent, SkeletonComponent],
  template: `
    <div class="page">
      <app-page-header
        title="Create user"
        subtitle="They can sign in as soon as you save."
        [breadcrumbs]="[{ label: 'Users', url: '/admin/users' }, { label: 'Create user' }]"
      />

      <form class="panel" [formGroup]="userForm" (ngSubmit)="onSubmit()" novalidate>
        <section class="form-section">
          <div class="form-section-intro">
            <h2>Account</h2>
            <p>Either the username or the email address works for signing in.</p>
          </div>
          <div class="form-fields">
            <div class="form-group">
              <label for="username" class="form-label">Username<span class="required">*</span></label>
              <input
                id="username"
                type="text"
                class="form-control"
                autocomplete="off"
                formControlName="username"
                [class.is-invalid]="usernameError()"
                [attr.aria-invalid]="!!usernameError()"
                aria-describedby="username-note"
              />
              @if (usernameError(); as message) {
                <span id="username-note" class="form-error">{{ message }}</span>
              } @else {
                <span id="username-note" class="form-hint">At least 3 characters, such as jane.smith.</span>
              }
            </div>
            <div class="form-group">
              <label for="email" class="form-label">Email<span class="required">*</span></label>
              <input
                id="email"
                type="email"
                class="form-control"
                autocomplete="off"
                formControlName="email"
                [class.is-invalid]="emailError()"
                [attr.aria-invalid]="!!emailError()"
                aria-describedby="email-note"
              />
              @if (emailError(); as message) {
                <span id="email-note" class="form-error">{{ message }}</span>
              }
            </div>
            <label class="choice field-wide">
              <input type="checkbox" formControlName="emailVerified" />
              <span>
                <span class="cell-main">Email address is verified</span>
                <span class="cell-sub">Untick this if nobody has confirmed that the address is theirs.</span>
              </span>
            </label>
          </div>
        </section>

        <section class="form-section">
          <div class="form-section-intro">
            <h2>Password</h2>
            <p>Share it with them privately. It is not emailed.</p>
          </div>
          <div class="form-fields">
            <div class="form-group">
              <label for="password" class="form-label">Password<span class="required">*</span></label>
              <input
                id="password"
                type="password"
                class="form-control"
                autocomplete="new-password"
                formControlName="password"
                [class.is-invalid]="passwordError()"
                [attr.aria-invalid]="!!passwordError()"
                aria-describedby="password-note"
              />
              @if (passwordError(); as message) {
                <span id="password-note" class="form-error">{{ message }}</span>
              } @else {
                <span id="password-note" class="form-hint">At least 8 characters.</span>
              }
            </div>
            <div class="form-group">
              <label for="confirmPassword" class="form-label">Repeat password<span class="required">*</span></label>
              <input
                id="confirmPassword"
                type="password"
                class="form-control"
                autocomplete="new-password"
                formControlName="confirmPassword"
                [class.is-invalid]="confirmError()"
                [attr.aria-invalid]="!!confirmError()"
                aria-describedby="confirm-note"
              />
              @if (confirmError(); as message) {
                <span id="confirm-note" class="form-error">{{ message }}</span>
              }
            </div>
          </div>
        </section>

        <section class="form-section">
          <div class="form-section-intro">
            <h2 id="roles-title">Roles</h2>
            <p>Roles decide what the user can see and do. You can change them later.</p>
          </div>
          <div class="form-fields" role="group" aria-labelledby="roles-title">
            @if (rolesError()) {
              <div class="notice notice-danger field-wide items-center justify-between">
                <span>Roles could not be loaded. You can still create the user and assign roles later.</span>
                <button type="button" class="btn btn-secondary btn-sm" (click)="loadRoles()">Try again</button>
              </div>
            } @else if (loadingRoles()) {
              <app-skeleton class="field-wide" [lines]="4" height="2.5rem" />
            } @else {
              @for (role of availableRoles(); track role.roleCode) {
                <label class="choice">
                  <input
                    type="checkbox"
                    [checked]="selectedRoles().includes(role.roleCode)"
                    (change)="toggleRole(role.roleCode)"
                  />
                  <span>
                    <span class="cell-main">{{ role.roleName }}</span>
                    <span class="cell-sub">{{ role.description }}</span>
                  </span>
                </label>
              } @empty {
                <p class="field-wide text-muted">There are no roles yet.</p>
              }
            }
          </div>
        </section>

        <div class="form-actions">
          <a routerLink="/admin/users" class="btn btn-secondary" [class.disabled]="submitting()">Cancel</a>
          <button type="submit" class="btn btn-primary" [disabled]="submitting()">
            @if (submitting()) {
              <span class="spinner"></span>
            }
            Create user
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .choice { height: 100%; }
    .choice input { flex: none; }
  `],
})
export class UserCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly roleService = inject(RoleService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly submitting = signal<boolean>(false);
  readonly availableRoles = signal<RoleResponse[]>([]);
  readonly loadingRoles = signal<boolean>(true);
  readonly rolesError = signal<boolean>(false);
  readonly selectedRoles = signal<string[]>([]);

  readonly userForm: FormGroup = this.fb.group(
    {
      username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
      confirmPassword: ['', [Validators.required]],
      emailVerified: [true],
    },
    { validators: passwordsMatch },
  );

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.loadingRoles.set(true);
    this.rolesError.set(false);
    this.roleService.searchRoles({ size: 100 }).subscribe({
      next: (res) => {
        this.availableRoles.set(res.data?.items ?? []);
        this.loadingRoles.set(false);
      },
      error: () => {
        this.rolesError.set(true);
        this.loadingRoles.set(false);
      },
    });
  }

  usernameError(): string {
    const e = this.touchedErrors('username');
    if (!e) return '';
    if (e['minlength']) return 'Use at least 3 characters.';
    if (e['maxlength']) return 'Use 150 characters or fewer.';
    return 'Enter a username.';
  }

  emailError(): string {
    const e = this.touchedErrors('email');
    if (!e) return '';
    if (e['email']) return 'Enter a full email address, such as jane@example.com.';
    if (e['maxlength']) return 'Use 255 characters or fewer.';
    return 'Enter an email address.';
  }

  passwordError(): string {
    const e = this.touchedErrors('password');
    if (!e) return '';
    if (e['minlength']) return 'Use at least 8 characters.';
    if (e['maxlength']) return 'Use 100 characters or fewer.';
    return 'Enter a password.';
  }

  confirmError(): string {
    if (this.touchedErrors('confirmPassword')) return 'Enter the password again.';
    const touched = this.userForm.controls['confirmPassword'].touched;
    return touched && this.userForm.hasError('mismatch') ? 'The passwords do not match.' : '';
  }

  private touchedErrors(name: string): ValidationErrors | null {
    const control = this.userForm.controls[name];
    return control.touched ? control.errors : null;
  }

  toggleRole(roleCode: string): void {
    this.selectedRoles.update((list) =>
      list.includes(roleCode) ? list.filter((r) => r !== roleCode) : [...list, roleCode],
    );
  }

  onSubmit(): void {
    if (this.submitting()) return;
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const { username, email, password, emailVerified } = this.userForm.value;
    this.userService.createUser({ username, email, password, emailVerified }).subscribe({
      next: (res) => this.assignRoles(username, res.data.referenceId),
      error: (err) => {
        this.submitting.set(false);
        this.notificationService.error(err?.error?.message || 'The user could not be created');
      },
    });
  }

  /** The user exists by now, so a role that fails is reported and can be retried from their page. */
  private assignRoles(username: string, userReferenceId: string): void {
    from(this.selectedRoles())
      .pipe(
        concatMap((roleCode) =>
          this.userService.assignRole({ userReferenceId, roleCode }).pipe(
            map(() => null),
            catchError(() => of(roleCode)),
          ),
        ),
        toArray(),
      )
      .subscribe((results) => {
        const failed = results.filter((code) => code !== null);
        this.submitting.set(false);
        if (failed.length) {
          this.notificationService.warning(
            `${username} was created, but these roles were not assigned: ${failed.join(', ')}`,
            'Some roles are missing',
          );
          this.router.navigate(['/admin/users', userReferenceId]);
        } else {
          this.notificationService.success(`${username} can now sign in`, 'User created');
          this.router.navigate(['/admin/users']);
        }
      });
  }
}
