import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { PreferenceService } from '../../../core/services/preference.service';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopNavbarComponent } from '../top-navbar/top-navbar.component';
import { ToastContainerComponent } from '../../components/toast/toast.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    SidebarComponent,
    TopNavbarComponent,
    ToastContainerComponent
  ],
  template: `
    <div
      class="app-shell"
      [class.top-nav-mode]="prefService.preferences().navigationMode === 'TOP_NAV'"
    >
      <!-- Global Toast Container -->
      <app-toast-container></app-toast-container>

      <!-- Sidebar (Desktop Sidebar Mode) -->
      @if (prefService.preferences().navigationMode === 'SIDEBAR') {
        <app-sidebar class="desktop-sidebar"></app-sidebar>
      }

      <!-- Mobile Sidebar Overlay Drawer -->
      @if (isMobileMenuOpen()) {
        <div class="mobile-sidebar-backdrop animate-fade-in" (click)="closeMobileMenu()">
          <div class="mobile-sidebar-drawer animate-slide-up" (click)="$event.stopPropagation()">
            <app-sidebar></app-sidebar>
          </div>
        </div>
      }

      <!-- Main Content Area -->
      <div class="main-wrapper">
        <app-top-navbar (toggleMobileMenu)="toggleMobileMenu()"></app-top-navbar>

        <main class="page-viewport">
          <div class="container-fluid page-content">
            <router-outlet></router-outlet>
          </div>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .app-shell {
      display: flex;
      min-height: 100vh;
      background-color: var(--bg-canvas);
    }

    .desktop-sidebar {
      @media (max-width: 1024px) {
        display: none;
      }
    }

    .main-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 100vh;
    }

    .page-viewport {
      flex: 1;
      padding: var(--space-6) 0 var(--space-12) 0;
    }

    .page-content {
      width: 100%;
    }

    /* Mobile Drawer */
    .mobile-sidebar-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1070;
      background-color: var(--bg-overlay);
      backdrop-filter: blur(2px);
      display: flex;
    }

    .mobile-sidebar-drawer {
      height: 100%;
      background-color: var(--bg-surface);
      box-shadow: var(--shadow-xl);
    }
  `]
})
export class AppShellComponent {
  readonly prefService = inject(PreferenceService);
  readonly isMobileMenuOpen = signal<boolean>(false);

  toggleMobileMenu(): void {
    if (window.innerWidth <= 1024) {
      this.isMobileMenuOpen.update(v => !v);
    } else {
      this.prefService.toggleSidebar();
    }
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }
}
