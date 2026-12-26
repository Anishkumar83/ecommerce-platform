import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Product } from '../../../core/models/product.models';
import { ProductImagesComponent } from './product-images.component';
import { fit } from './shrink-image';

describe('ProductImagesComponent', () => {
  function show(imageReferences: string[], canEdit = true) {
    TestBed.configureTestingModule({ imports: [ProductImagesComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(ProductImagesComponent);
    fixture.componentRef.setInput('product', { referenceId: 'P1', name: 'Speaker', imageReferences } as Product);
    fixture.componentRef.setInput('canEdit', canEdit);
    fixture.detectChanges();
    return fixture;
  }

  it('makes another picture the main one', () => {
    const fixture = show(['A', 'B']);
    fixture.nativeElement.querySelector('[aria-label="Make picture 2 the main picture"]').click();
    const request = TestBed.inject(HttpTestingController).expectOne('/api/v1/product/image/main');
    expect(request.request.body).toEqual({ referenceId: 'P1', imageReferenceId: 'B' });
  });

  it('stops offering uploads at eight pictures', () => {
    expect(show(['1', '2', '3', '4', '5', '6', '7']).nativeElement.querySelector('input[type=file]')).not.toBeNull();
    TestBed.resetTestingModule();
    expect(show(['1', '2', '3', '4', '5', '6', '7', '8']).nativeElement.querySelector('input[type=file]')).toBeNull();
  });

  it('has nothing to press without the right to edit', () => {
    expect(show(['A', 'B'], false).nativeElement.querySelectorAll('button, input').length).toBe(0);
  });

  it('shrinks large pictures and leaves small ones alone', () => {
    expect(fit(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fit(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
