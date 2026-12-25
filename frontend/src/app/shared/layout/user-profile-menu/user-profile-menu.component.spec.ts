import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { UserProfileMenuComponent } from './user-profile-menu.component';
import { AuthService } from '../../../core/services/auth.service';
import { PreferenceService } from '../../../core/services/preference.service';

describe('UserProfileMenuComponent', () => {
  let fixture: ComponentFixture<UserProfileMenuComponent>;
  let component: UserProfileMenuComponent;
  let mockAuthService: any;
  let mockPrefService: any;

  beforeEach(async () => {
    mockAuthService = {
      currentUser: signal({
        referenceId: 'USR001',
        username: 'admin',
        email: 'admin@ecommerce.platform',
        roles: ['PLATFORM_ADMIN'],
        statusCode: 'ACTIVE',
        activeCode: 'ACTV',
        emailVerified: true
      }),
      userRoles: signal(['PLATFORM_ADMIN']),
      activePersona: signal(null),
      logout: vi.fn().mockReturnValue(of({ success: true }))
    };

    mockPrefService = {
      preferences: signal({
        navigationMode: 'SIDEBAR',
        theme: 'LIGHT',
        sidebarCollapsed: false
      }),
      setNavigationMode: vi.fn(),
      setTheme: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [UserProfileMenuComponent],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: PreferenceService, useValue: mockPrefService },
        { provide: ActivatedRoute, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UserProfileMenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and initialize closed', () => {
    expect(component).toBeTruthy();
    expect(component.isOpen()).toBe(false);
    expect(fixture.nativeElement.querySelector('.user-menu-dropdown')).toBeNull();
  });

  it('should toggle menu open and display user details on avatar click', () => {
    const avatarBtn = fixture.nativeElement.querySelector('.avatar-trigger-btn') as HTMLButtonElement;
    avatarBtn.click();
    fixture.detectChanges();

    expect(component.isOpen()).toBe(true);
    const dropdown = fixture.nativeElement.querySelector('.user-menu-dropdown');
    expect(dropdown).not.toBeNull();

    const userName = dropdown.querySelector('.user-name');
    expect(userName.textContent).toContain('admin');
  });

  it('should close menu on outside document click', () => {
    component.isOpen.set(true);
    fixture.detectChanges();

    expect(component.isOpen()).toBe(true);

    // Simulate click outside the component
    const outsideEl = document.createElement('div');
    document.body.appendChild(outsideEl);
    component.onDocumentClick(new MouseEvent('click', { bubbles: true }));

    expect(component.isOpen()).toBe(false);
    document.body.removeChild(outsideEl);
  });

  it('should close menu when escape key is pressed', () => {
    component.isOpen.set(true);
    fixture.detectChanges();

    component.onEscape();
    expect(component.isOpen()).toBe(false);
  });

  it('should call authService.logout on Sign Out click', () => {
    component.isOpen.set(true);
    fixture.detectChanges();

    const logoutBtn = fixture.nativeElement.querySelector('.logout-item') as HTMLButtonElement;
    expect(logoutBtn).not.toBeNull();
    logoutBtn.click();

    expect(mockAuthService.logout).toHaveBeenCalled();
    expect(component.isOpen()).toBe(false);
  });
});
