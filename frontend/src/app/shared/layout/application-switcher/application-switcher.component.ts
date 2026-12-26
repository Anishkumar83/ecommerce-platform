import { Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Application } from '../../../core/models/application.models';
import { ApplicationService } from '../../../core/services/application.service';
import { IconComponent } from '../../components/icon/icon.component';

@Component({
  selector: 'app-application-switcher',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="wrap">
      <button
        type="button"
        class="switcher-trigger-btn"
        (click)="toggleSwitcher($event)"
        [attr.aria-expanded]="isOpen()"
        aria-label="Switch application"
      >
        <app-icon name="apps" [size]="18" />
        <span class="current">Applications</span>
        <app-icon name="chevron-down" [size]="14" />
      </button>

      @if (isOpen()) {
        <div class="switcher-dropdown animate-slide-up" (click)="$event.stopPropagation()">
          <input
            type="text"
            class="form-control"
            [(ngModel)]="searchQuery"
            placeholder="Find an application"
            aria-label="Find an application"
          />
          <div class="list">
            @for (app of filteredApplications(); track app.code) {
              <button
                type="button"
                class="app-card-item"
                [class.active-app]="appService.activeApplication().code === app.code"
                (click)="selectApp(app)"
              >
                <app-icon [name]="app.icon" [size]="18" />
                <span>
                  <span class="name">{{ app.name }}</span>
                  <span class="desc">{{ app.description }}</span>
                </span>
              </button>
            } @empty {
              <p class="none">No application matches "{{ searchQuery }}"</p>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .wrap {
        position: relative;
      }
      .switcher-trigger-btn {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        height: 32px;
        margin-left: -8px;
        padding: 0 8px;
        border: 0;
        border-radius: var(--radius-md);
        background: none;
        color: var(--text-primary);
        font: inherit;
        font-weight: 550;
        cursor: pointer;
      }
      .switcher-trigger-btn:hover,
      .switcher-trigger-btn[aria-expanded='true'] {
        background: var(--bg-inset);
      }
      .switcher-dropdown {
        position: absolute;
        top: calc(100% + 8px);
        left: -8px;
        z-index: 1050;
        width: min(620px, calc(100vw - 32px));
        padding: var(--space-3);
        border: 1px solid var(--border-default);
        border-radius: var(--radius-lg);
        background: var(--bg-surface-elevated);
        box-shadow: var(--shadow-lg);
      }
      .list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 2px;
        max-height: 60vh;
        margin-top: var(--space-2);
        overflow-y: auto;
      }
      .app-card-item {
        display: flex;
        gap: var(--space-3);
        padding: var(--space-3);
        border: 0;
        border-left: 4px solid transparent;
        background: none;
        color: var(--text-secondary);
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .app-card-item:hover {
        background: var(--bg-surface-hover);
      }
      .active-app {
        border-left-color: var(--color-signal);
        background: var(--bg-inset);
      }
      .name {
        display: block;
        font-weight: 600;
        color: var(--text-primary);
      }
      .desc {
        display: block;
        font-size: var(--font-size-sm);
        color: var(--text-muted);
      }
      .none {
        padding: var(--space-4);
      }
      @media (max-width: 640px) {
        .current {
          display: none;
        }
        .switcher-dropdown {
          position: fixed;
          top: calc(var(--navbar-height) + 4px);
          left: 16px;
        }
      }
    `,
  ],
})
export class ApplicationSwitcherComponent {
  readonly appService = inject(ApplicationService);

  readonly isOpen = signal<boolean>(false);
  searchQuery = '';

  @HostListener('document:click')
  onDocumentClick(): void {
    this.isOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isOpen.set(false);
  }

  toggleSwitcher(event: MouseEvent): void {
    event.stopPropagation();
    this.isOpen.update(v => !v);
  }

  closeSwitcher(): void {
    this.isOpen.set(false);
  }

  selectApp(app: Application): void {
    this.closeSwitcher();
    this.appService.switchApplication(app.code, true);
  }

  filteredApplications(): Application[] {
    const query = this.searchQuery.trim().toLowerCase();
    const available = this.appService.availableApplications();
    if (!query) return available;
    return available.filter(
      a => a.name.toLowerCase().includes(query) || a.description.toLowerCase().includes(query)
    );
  }
}
