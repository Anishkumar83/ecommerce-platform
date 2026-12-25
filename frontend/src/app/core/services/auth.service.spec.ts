import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created and initially unauthenticated', () => {
    expect(service).toBeTruthy();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
  });

  it('should generate and persist a stable deviceId', () => {
    const dev1 = service.getDeviceId();
    expect(dev1).toBeTruthy();
    expect(dev1.startsWith('dev-')).toBe(true);

    const dev2 = service.getDeviceId();
    expect(dev2).toBe(dev1);
  });

  it('should recognize PLATFORM_ADMIN has any permission', () => {
    service.userRoles.set(['PLATFORM_ADMIN']);
    expect(service.hasPermission('ANY_RANDOM_PERM')).toBe(true);
    expect(service.hasRole('PLATFORM_ADMIN')).toBe(true);
  });

  it('should check specific permissions for regular roles', () => {
    service.userRoles.set(['ORDER_MANAGER']);
    service.userPermissions.set(['ORDER_READ', 'ORDER_UPDATE']);

    expect(service.hasPermission('ORDER_READ')).toBe(true);
    expect(service.hasPermission('ORDER_DELETE')).toBe(false);
  });

  it('should execute login call to /api/v1/auth/login with POST method', () => {
    service.login({ username: 'testuser', password: 'password123' }).subscribe((res) => {
      expect(res.success).toBe(true);
      expect(service.isAuthenticated()).toBe(true);
      expect(service.getAccessToken()).toBe('jwt-access-token');
      expect(service.getRefreshToken()).toBe('rtk-refresh-token');
    });

    const req = httpMock.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.username).toBe('testuser');

    req.flush({
      success: true,
      code: 'SUCCESS',
      message: 'Login successful',
      data: {
        accessToken: 'jwt-access-token',
        refreshToken: 'rtk-refresh-token',
        tokenType: 'Bearer',
        expiresIn: 900,
        user: {
          referenceId: 'USR-TEST-001',
          username: 'testuser',
          email: 'test@platform.com',
          statusCode: 'ACTIVE',
          activeCode: 'ACTIVE',
          emailVerified: true,
          failedLoginCount: 0,
          version: 1,
          createdAt: new Date().toISOString(),
          roles: ['ROLE_USER']
        }
      }
    });
  });
});
