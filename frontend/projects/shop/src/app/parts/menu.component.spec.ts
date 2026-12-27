import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Category } from '../core/models';
import { MenuComponent } from './menu.component';
import { SearchPanelComponent } from './search-panel.component';

const CATEGORIES: Category[] = [
  { referenceId: 'MEN', name: 'Men', count: 3, children: [{ referenceId: 'M-SHIRTS', name: 'Shirts', count: 2, children: [] }] },
  { referenceId: 'HOME', name: 'Home', count: 1, children: [] },
];

describe('finding a category', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] }));

  it('opens level by level, and links straight to a category without subcategories', () => {
    const fixture = TestBed.createComponent(MenuComponent);
    fixture.componentRef.setInput('categories', CATEGORIES);
    fixture.detectChanges();
    const [first, second] = fixture.nativeElement.querySelectorAll('.level') as HTMLElement[];
    expect(first.querySelector('li a')!.getAttribute('href')).toBe('/search?category=HOME');
    expect(second.hasAttribute('inert')).toBe(true);
    first.querySelector<HTMLElement>('button')!.click();
    fixture.detectChanges();
    expect([first.hasAttribute('inert'), second.hasAttribute('inert')]).toEqual([true, false]);
    expect([...second.querySelectorAll('li a')].map((a) => a.getAttribute('href'))).toEqual(['/search?category=MEN', '/search?category=M-SHIRTS']);
    second.querySelector<HTMLElement>('.back')!.click();
    fixture.detectChanges();
    expect([first.hasAttribute('inert'), second.hasAttribute('inert')]).toEqual([false, true]);
  });

  it('suggests matching subcategories while typing', () => {
    const fixture = TestBed.createComponent(SearchPanelComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/v1/shop/categories').flush({ data: CATEGORIES });
    const box = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    box.value = 'shir';
    box.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const links = [...fixture.nativeElement.querySelectorAll('.aisles a')] as HTMLElement[];
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['ShirtsMen', '/search?category=M-SHIRTS']]);
  });
});
