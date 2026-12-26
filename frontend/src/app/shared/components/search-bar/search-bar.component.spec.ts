import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SearchBarComponent } from './search-bar.component';

describe('SearchBarComponent', () => {
  let fixture: ComponentFixture<SearchBarComponent>;
  let component: SearchBarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchBarComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(SearchBarComponent);
    component = fixture.componentInstance;
  });

  it('should render custom placeholder', () => {
    fixture.componentRef.setInput('placeholder', 'Search users...');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.placeholder).toBe('Search users...');
  });

  it('should emit debounced search change', async () => {
    let emitted = '';
    component.searchChange.subscribe((val: string) => {
      emitted = val;
    });

    component.onInputChange('alice');
    expect(emitted).toBe(''); // not yet debounced

    await new Promise(resolve => setTimeout(resolve, 350));
    expect(emitted).toBe('alice');
  });

  it('should clear search term and emit empty string', () => {
    let emitted = 'initial';
    component.searchChange.subscribe((val: string) => {
      emitted = val;
    });

    component.searchTerm.set('test');
    component.clear();

    expect(component.searchTerm()).toBe('');
    expect(emitted).toBe('');
  });

  it('should emit the same term again after the parent clears it', async () => {
    const emitted: string[] = [];
    component.searchChange.subscribe((val: string) => emitted.push(val));
    const wait = () => new Promise(resolve => setTimeout(resolve, 350));

    component.onInputChange('alice');
    await wait();
    fixture.componentRef.setInput('value', 'alice');
    fixture.detectChanges();
    fixture.componentRef.setInput('value', '');
    fixture.detectChanges();
    component.onInputChange('alice');
    await wait();

    expect(emitted).toEqual(['alice', 'alice']);
  });
});
