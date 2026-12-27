import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DeliveryComponent, readPincodes } from './delivery.component';

const API = '/api/v1/product/';

describe('DeliveryComponent', () => {
  function open() {
    TestBed.configureTestingModule({ imports: [DeliveryComponent], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(DeliveryComponent);
    fixture.detectChanges();
    http.expectOne(API + 'sellers').flush({ data: [{ partyReferenceId: 'S1', name: 'Alpha', canPublish: true }] });
    http.expectOne(API + 'delivery/detail').flush({ data: { sellerPartyReferenceId: 'S1', version: null, allIndia: true, states: [], alsoPincodes: [], neverPincodes: [] } });
    fixture.detectChanges();
    return { http, page: fixture.componentInstance };
  }

  it('saves states and PIN codes for the seller', () => {
    const { http, page } = open();
    page.mode(false);
    expect(page.problem()).toContain('no place');
    page.states.set(['Karnataka']);
    page.also.set('600001, 6000\n600001');
    expect(page.problem()).toBe('');
    page.save();
    expect(http.expectOne(API + 'delivery/save').request.body).toEqual({ sellerPartyReferenceId: 'S1', version: null, allIndia: false, states: ['Karnataka'], alsoPincodes: ['600001', '6000'], neverPincodes: [] });
  });

  it('saves nothing that cannot be right', () => {
    const { http, page } = open();
    page.never.set('56003X');
    page.save();
    page.never.set('560');
    page.also.set('560');
    expect(page.problem()).toContain('both lists');
    page.save();
    http.expectNone(API + 'delivery/save');
    expect(readPincodes(' ')).toEqual([]);
  });
});
