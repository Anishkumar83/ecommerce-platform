import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StatusBadgeComponent } from './status-badge.component';

describe('StatusBadgeComponent', () => {
  let fixture: ComponentFixture<StatusBadgeComponent>;
  let component: StatusBadgeComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusBadgeComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(StatusBadgeComponent);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should render active class for ACTIVE status', () => {
    fixture.componentRef.setInput('status', 'ACTIVE');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const badge = el.querySelector('.status-badge');
    expect(badge?.classList.contains('status-badge-active')).toBe(true);
    expect(badge?.textContent?.trim()).toBe('ACTIVE');
  });

  it('should render locked class for LOCKED status', () => {
    fixture.componentRef.setInput('status', 'LOCKED');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const badge = el.querySelector('.status-badge');
    expect(badge?.classList.contains('status-badge-locked')).toBe(true);
  });

  it('should render custom label when provided', () => {
    fixture.componentRef.setInput('status', 'ACTIVE');
    fixture.componentRef.setInput('customLabel', 'PRE-VERIFIED');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent?.trim()).toBe('PRE-VERIFIED');
  });
});
