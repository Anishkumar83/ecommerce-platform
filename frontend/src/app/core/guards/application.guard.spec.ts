import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { applicationAccessGuard } from './application.guard';
import { AuthService } from '../services/auth.service';
import { ApplicationService } from '../services/application.service';

describe('applicationAccessGuard', () => {
  let mockAuthService: any;
  let mockAppService: any;
  let mockRouter: any;

  beforeEach(() => {
    mockAuthService = {
      isAuthenticated: vi.fn().mockReturnValue(true)
    };

    mockAppService = {
      isApplicationAuthorized: vi.fn(),
      availableApplications: vi.fn().mockReturnValue([
        { code: 'PARTY', route: '/party/dashboard' }
      ])
    };

    mockRouter = {
      createUrlTree: vi.fn((commands: string[]) => ({ url: commands.join('/') } as unknown as UrlTree))
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: ApplicationService, useValue: mockAppService },
        { provide: Router, useValue: mockRouter }
      ]
    });
  });

  it('should redirect unauthenticated user to /login', () => {
    mockAuthService.isAuthenticated.mockReturnValue(false);

    const guard = applicationAccessGuard('ADMIN');
    const result = TestBed.runInInjectionContext(() => (guard as any)());

    expect(mockRouter.createUrlTree).toHaveBeenCalledWith(['/login']);
    expect(result).toEqual({ url: '/login' });
  });

  it('should allow access when application is authorized', () => {
    mockAuthService.isAuthenticated.mockReturnValue(true);
    mockAppService.isApplicationAuthorized.mockReturnValue(true);

    const guard = applicationAccessGuard('ADMIN');
    const result = TestBed.runInInjectionContext(() => (guard as any)());

    expect(result).toBe(true);
  });

  it('should redirect unauthorized user to their first available application route', () => {
    mockAuthService.isAuthenticated.mockReturnValue(true);
    mockAppService.isApplicationAuthorized.mockReturnValue(false);

    const guard = applicationAccessGuard('ADMIN');
    const result = TestBed.runInInjectionContext(() => (guard as any)());

    expect(mockRouter.createUrlTree).toHaveBeenCalledWith(['/party/dashboard']);
    expect(result).toEqual({ url: '/party/dashboard' });
  });
});
