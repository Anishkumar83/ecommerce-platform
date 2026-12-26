import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { PreviewListComponent } from './preview-list.component';

describe('PreviewListComponent', () => {
  let fixture: ComponentFixture<PreviewListComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PreviewListComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(PreviewListComponent);
    const inputs = {
      title: 'Orders',
      subtitle: 'Orders customers have placed.',
      service: 'orders',
      columns: [
        { key: 'customer', label: 'Customer', kind: 'name' },
        { key: 'status', label: 'Status', kind: 'status' },
      ],
      rows: [
        { customer: 'Amara Okafor', status: 'SHIPPED' },
        { customer: 'Lucas Vance', status: 'PENDING' },
        { customer: 'Amara Diallo', status: 'PENDING' },
      ],
      statuses: [
        { code: 'SHIPPED', label: 'Shipped', tone: 'ACTIVE' },
        { code: 'PENDING', label: 'Pending', tone: 'PENDING' },
      ],
      searchKeys: ['customer'],
      searchPlaceholder: 'Customer',
    };
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
  });

  const names = () => {
    fixture.detectChanges();
    const cells: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.cell-main');
    return Array.from(cells, (cell) => cell.textContent?.trim());
  };

  it('says the rows are sample data', () => {
    expect(fixture.nativeElement.querySelector('.notice').textContent).toContain(
      'Sample data. The orders service is not connected yet.',
    );
  });

  it('combines search and status, and reset clears both', () => {
    expect(names()).toHaveLength(3);

    fixture.componentInstance.search.set(' amara ');
    expect(names()).toEqual(['Amara Okafor', 'Amara Diallo']);

    fixture.componentInstance.status.set('PENDING');
    expect(names()).toEqual(['Amara Diallo']);

    fixture.componentInstance.reset();
    expect(names()).toHaveLength(3);
  });
});
