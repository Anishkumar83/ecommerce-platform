import { Component, inject } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { AuthFrameComponent } from '../auth-frame/auth-frame.component';

/** For accounts that work, but have nothing to do in the back office. Customers belong in the shop. */
@Component({
  selector: 'app-no-access',
  standalone: true,
  imports: [AuthFrameComponent],
  template: `
    <app-auth-frame [title]="isCustomer ? 'This area is for staff and sellers' : 'Nothing is open to you yet'">
      <div class="content">
        @if (isCustomer) {
          <p>Your customer account is fine, but it is for shopping. The shop is not open yet.</p>
        } @else {
          <p>Your account has no role that opens a page here. Ask an administrator to give you one.</p>
        }
        <button type="button" class="btn btn-primary btn-lg" (click)="signOut()">Sign out</button>
      </div>
    </app-auth-frame>
  `,
  styles: [`.content { display: grid; gap: var(--space-6); margin-top: var(--space-6); }`],
})
export class NoAccessComponent {
  private readonly auth = inject(AuthService);
  readonly isCustomer = this.auth.userRoles().includes('CUSTOMER');

  signOut(): void {
    this.auth.logout().subscribe();
  }
}
