import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ApplicationSwitcherComponent } from './application-switcher.component';
import { ApplicationService } from '../../../core/services/application.service';
import { APPLICATION_CATALOG } from '../../../core/config/application-catalog.config';

describe('ApplicationSwitcherComponent', () => {
  let fixture: ComponentFixture<ApplicationSwitcherComponent>;
  let component: ApplicationSwitcherComponent;
  let mockAppService: any;

  beforeEach(async () => {
    mockAppService = {
      availableApplications: signal(APPLICATION_CATALOG),
      activeApplication: signal(APPLICATION_CATALOG[0]),
      switchApplication: vi.fn((code: string) => {
        const found = APPLICATION_CATALOG.find(a => a.code === code);
        if (found) {
          mockAppService.activeApplication.set(found);
        }
      })
    };

    await TestBed.configureTestingModule({
      imports: [ApplicationSwitcherComponent],
      providers: [
        { provide: ApplicationService, useValue: mockAppService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ApplicationSwitcherComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with dropdown initially closed', () => {
    expect(component).toBeTruthy();
    expect(component.isOpen()).toBe(false);
    expect(fixture.nativeElement.querySelector('.switcher-dropdown')).toBeNull();
  });

  it('should open dropdown when switcher trigger button is clicked', () => {
    const trigger = fixture.nativeElement.querySelector('.switcher-trigger-btn') as HTMLButtonElement;
    expect(trigger).not.toBeNull();
    trigger.click();
    fixture.detectChanges();

    expect(component.isOpen()).toBe(true);
    const dropdown = fixture.nativeElement.querySelector('.switcher-dropdown');
    expect(dropdown).not.toBeNull();
  });

  it('should filter applications based on search query', () => {
    component.searchQuery = 'Work';
    const filtered = component.filteredApplications();
    expect(filtered.length).toBe(1);
    expect(filtered[0].code).toBe('WORKFLOW');

    component.searchQuery = 'Catalog';
    const filteredProd = component.filteredApplications();
    expect(filteredProd.length).toBe(1);
    expect(filteredProd[0].code).toBe('PRODUCT');
  });

  it('should switch application and close dropdown when an app card is clicked', () => {
    component.isOpen.set(true);
    fixture.detectChanges();

    const appCards = fixture.nativeElement.querySelectorAll('.app-card-item') as NodeListOf<HTMLElement>;
    expect(appCards.length).toBeGreaterThan(0);

    // Click the second app card (People & Organizations)
    appCards[1].click();
    fixture.detectChanges();

    expect(mockAppService.switchApplication).toHaveBeenCalledWith('PARTY', true);
    expect(component.isOpen()).toBe(false);
  });
});
