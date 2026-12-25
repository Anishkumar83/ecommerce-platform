import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { signal } from '@angular/core';
import { ApplicationService } from './application.service';
import { AuthService } from './auth.service';
import { ApplicationCode, Persona } from '../models/application.models';

describe('ApplicationService', () => {
  let service: ApplicationService;
  let mockAuthService: any;
  let mockRouter: any;

  beforeEach(() => {
    localStorage.clear();

    mockAuthService = {
      userRoles: signal<string[]>(['PLATFORM_ADMIN']),
      currentUser: signal({
        referenceId: 'USR001',
        username: 'admin',
        roles: ['PLATFORM_ADMIN']
      })
    };

    mockRouter = {
      navigateByUrl: vi.fn(),
      events: {
        pipe: vi.fn().mockReturnValue({
          subscribe: vi.fn()
        })
      }
    };

    TestBed.configureTestingModule({
      providers: [
        ApplicationService,
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter }
      ]
    });

    service = TestBed.inject(ApplicationService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created and have initial applications catalog loaded', () => {
    expect(service).toBeTruthy();
    expect(service.allApplications().length).toBeGreaterThanOrEqual(8);
  });

  it('should provide all applications to PLATFORM_ADMIN', () => {
    mockAuthService.userRoles.set(['PLATFORM_ADMIN']);
    const available = service.availableApplications();
    expect(available.length).toBe(service.allApplications().length);
    expect(service.isApplicationAuthorized('ADMIN')).toBe(true);
    expect(service.isApplicationAuthorized('PRODUCT')).toBe(true);
    expect(service.isApplicationAuthorized('WORKFLOW')).toBe(true);
  });

  it('should restrict available applications for PARTY_ADMIN', () => {
    mockAuthService.userRoles.set(['PARTY_ADMIN']);
    const available = service.availableApplications();
    const appCodes = available.map(a => a.code);
    expect(appCodes).toContain('PARTY');
    expect(appCodes).not.toContain('PRODUCT');
    expect(service.isApplicationAuthorized('PARTY')).toBe(true);
    expect(service.isApplicationAuthorized('PRODUCT')).toBe(false);
  });

  it('should restrict available applications for PRODUCT_ADMIN', () => {
    mockAuthService.userRoles.set(['PRODUCT_ADMIN']);
    const available = service.availableApplications();
    const appCodes = available.map(a => a.code);
    expect(appCodes).toContain('PRODUCT');
    expect(appCodes).not.toContain('PARTY');
    expect(service.isApplicationAuthorized('PRODUCT')).toBe(true);
    expect(service.isApplicationAuthorized('PARTY')).toBe(false);
  });

  it('should restrict available applications for CUSTOMER so that PARTY is not accessible', () => {
    mockAuthService.userRoles.set(['CUSTOMER']);
    const available = service.availableApplications();
    const appCodes = available.map(a => a.code);
    expect(appCodes).not.toContain('PARTY');
    expect(service.isApplicationAuthorized('PARTY')).toBe(false);
  });

  it('should switch active application and store in localStorage', () => {
    service.switchApplication('WORKFLOW', true);
    expect(service.activeApplication().code).toBe('WORKFLOW');
    expect(localStorage.getItem('ecom_active_app')).toBe('WORKFLOW');
    expect(mockRouter.navigateByUrl).toHaveBeenCalledWith(service.getApplication('WORKFLOW')?.route);
  });

  it('should manage active persona for development simulation', () => {
    const testPersona: Persona = {
      id: 'test-persona',
      name: 'Test Persona',
      description: 'Test description',
      role: 'Tester',
      roles: ['PARTY_ADMIN'],
      permissions: ['PARTY_READ'],
      defaultApp: 'PARTY',
      applications: ['PARTY']
    };

    service.setActivePersona(testPersona);
    expect(service.activePersona()?.id).toBe('test-persona');
    expect(localStorage.getItem('ecom_active_persona')).toContain('test-persona');

    service.setActivePersona(null);
    expect(service.activePersona()).toBeNull();
    expect(localStorage.getItem('ecom_active_persona')).toBeNull();
  });
});
