import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'admin/dashboard', component: LoginComponent },
          { path: 'party/dashboard', component: LoginComponent },
          { path: 'party/people', component: LoginComponent }
        ])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should create and initialize form with organization, username, and password fields', () => {
    expect(component).toBeTruthy();
    expect(component.loginForm.contains('organization')).toBe(true);
    expect(component.loginForm.contains('username')).toBe(true);
    expect(component.loginForm.contains('password')).toBe(true);
    expect(component.loginForm.valid).toBe(false);
  });

  it('should auto-fill form fields when a demo account card is selected without auto-submitting', () => {
    const demo = component.demoAccounts.find(a => a.username === 'platform.admin');
    expect(demo).toBeTruthy();

    component.fillCredentials(demo!);

    expect(component.loginForm.get('organization')?.value).toBe('E-Commerce Platform');
    expect(component.loginForm.get('username')?.value).toBe('platform.admin');
    expect(component.loginForm.get('password')?.value).toBe('Admin@123');
    expect(component.selectedDemoUsername()).toBe('platform.admin');
    expect(component.loginForm.valid).toBe(true);
  });

  it('should trigger real authService.login via POST /api/v1/auth/login when form is submitted', () => {
    component.loginForm.patchValue({
      organization: 'Global Retail Alliance',
      username: 'alice.partner',
      password: 'Partner@123'
    });

    component.onSubmit();

    expect(component.loading()).toBe(true);

    const req = httpMock.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.username).toBe('alice.partner');
    expect(req.request.body.password).toBe('Partner@123');

    req.flush({
      success: true,
      code: 'SUCCESS',
      message: 'Authenticated successfully',
      data: {
        accessToken: 'mock-jwt-token',
        refreshToken: 'mock-refresh-token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        user: {
          referenceId: 'USR-ALICE',
          username: 'alice.partner',
          roles: ['PARTNER_ADMIN']
        }
      }
    });

    expect(component.loading()).toBe(false);
  });
});
