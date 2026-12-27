import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiResponse, PageDto } from '../models/api-response.model';
import { CustomerSummary, Order, OrderSearchRequest, OrderStats, OrderStatus, ReturnRequest, ReturnStatus } from '../models/order.models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  private post<T>(path: string, body: unknown = {}): Observable<ApiResponse<T>> {
    return this.http.post<ApiResponse<T>>(`/api/v1/order/${path}`, body);
  }

  search(request: OrderSearchRequest) {
    return this.post<PageDto<Order>>('search', request);
  }

  getDetail(referenceId: string) {
    return this.post<Order>('detail', { referenceId });
  }

  getStats() {
    return this.post<OrderStats>('stats');
  }

  updateStatus(order: Order, statusCode: OrderStatus, trackingNumber: string, note: string) {
    return this.post<Order>('status', { referenceId: order.referenceId, version: order.version, statusCode, trackingNumber, note });
  }

  searchReturns(request: OrderSearchRequest) {
    return this.post<PageDto<ReturnRequest>>('return/search', request);
  }

  getReturn(referenceId: string) {
    return this.post<ReturnRequest>('return/detail', { referenceId });
  }

  /** `sellable` says whether goods that came back go into stock again. */
  updateReturn(request: ReturnRequest, statusCode: ReturnStatus, note: string, sellable: boolean) {
    return this.post<ReturnRequest>('return/status', { referenceId: request.referenceId, version: request.version, statusCode, note, sellable });
  }

  /** People who never ordered are missing from the answer. */
  getCustomers(userReferenceIds: string[]) {
    return this.post<CustomerSummary[]>('customer/summary', { userReferenceIds });
  }

  /** By name, phone number or email. Without a query, the customers with most orders. */
  findCustomers(query?: string) {
    return this.post<CustomerSummary[]>('customer/search', { query });
  }
}
