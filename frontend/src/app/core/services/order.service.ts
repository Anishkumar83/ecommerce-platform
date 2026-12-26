import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiResponse, PageDto } from '../models/api-response.model';
import { Order, OrderSearchRequest, OrderStats, OrderStatus } from '../models/order.models';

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
}
