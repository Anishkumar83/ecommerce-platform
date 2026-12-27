package com.ecommerce.platform.order.service;

import com.ecommerce.platform.order.dto.response.CustomerSummaryResponse;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.order.dto.request.CheckoutRequest;
import com.ecommerce.platform.order.dto.request.OrderSearchRequest;
import com.ecommerce.platform.order.dto.request.OrderStatusRequest;
import com.ecommerce.platform.order.dto.response.OrderResponse;
import com.ecommerce.platform.order.dto.response.OrderStatsResponse;

import java.util.List;

public interface OrderService {

    List<OrderResponse> checkout(CheckoutRequest request);

    PageResult<OrderResponse> findMine(OrderSearchRequest request);

    OrderResponse getMine(String referenceId);

    /** Customers can cancel until the seller has packed the order. */
    OrderResponse cancelMine(String referenceId);

    /** From here on: staff reach every order, everyone else those of the sellers they are linked to. */
    PageResult<OrderResponse> search(OrderSearchRequest request);

    OrderResponse getDetail(String referenceId);

    OrderResponse updateStatus(OrderStatusRequest request);

    OrderStatsResponse getStats();

    /** Those of them who have ordered something. */
    List<CustomerSummaryResponse> getCustomers(List<String> userReferenceIds);

    /** By name, phone number or email. Without a query, the best customers. */
    List<CustomerSummaryResponse> findCustomers(String query);
}
