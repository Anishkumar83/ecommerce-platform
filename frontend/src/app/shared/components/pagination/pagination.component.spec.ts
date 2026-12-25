import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaginationComponent } from './pagination.component';

describe('PaginationComponent', () => {
  let fixture: ComponentFixture<PaginationComponent>;
  let component: PaginationComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaginationComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(PaginationComponent);
    component = fixture.componentInstance;
  });

  it('should calculate start and end items accurately', () => {
    fixture.componentRef.setInput('page', 0);
    fixture.componentRef.setInput('size', 20);
    fixture.componentRef.setInput('totalElements', 55);
    fixture.componentRef.setInput('totalPages', 3);
    fixture.detectChanges();

    expect(component.startItem()).toBe(1);
    expect(component.endItem()).toBe(20);

    fixture.componentRef.setInput('page', 2);
    fixture.detectChanges();

    expect(component.startItem()).toBe(41);
    expect(component.endItem()).toBe(55);
  });

  it('should emit pageChange when navigating', () => {
    fixture.componentRef.setInput('page', 0);
    fixture.componentRef.setInput('size', 20);
    fixture.componentRef.setInput('totalElements', 50);
    fixture.componentRef.setInput('totalPages', 3);
    fixture.detectChanges();

    let emittedPage = -1;
    component.pageChange.subscribe((p: number) => {
      emittedPage = p;
    });

    component.onPageChange(1);
    expect(emittedPage).toBe(1);
  });
});
