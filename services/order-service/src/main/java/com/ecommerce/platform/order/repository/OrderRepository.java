package com.ecommerce.platform.order.repository;

import com.ecommerce.platform.order.dto.response.CustomerSummaryResponse;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.order.domain.Checkout;
import com.ecommerce.platform.order.domain.CustomerOrder;
import com.ecommerce.platform.order.dto.request.OrderSearchRequest;
import com.ecommerce.platform.order.dto.response.OrderEventResponse;
import com.ecommerce.platform.order.dto.response.OrderLineResponse;
import com.ecommerce.platform.order.dto.response.OrderStatsResponse;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Where a method takes sellers, null means every seller and an empty collection means none. */
public interface OrderRepository {

    /** Empty when this customer already used the request id. */
    Optional<Checkout> startCheckout(String referenceId, String customer, String requestId);

    Optional<Checkout> findCheckout(String customer, String requestId);

    /** False when the checkout is no longer in the status it is moving from. */
    boolean moveCheckout(Long id, String from, String to);

    /** Checkouts that were left halfway before the given time. */
    List<Checkout> findStuckCheckouts(Instant before);

    CustomerOrder save(CustomerOrder order, List<OrderLineResponse> lines);

    void updateStatus(CustomerOrder order, String statusCode, String trackingNumber, String updatedBy, Long expectedVersion);

    void addEvent(Long orderId, String statusCode, String note, String createdBy);

    Optional<CustomerOrder> findByReferenceId(String referenceId);

    List<CustomerOrder> findByCheckout(Long checkoutId);

    PageResult<CustomerOrder> findByCustomer(String customer, int page, int size);

    PageResult<CustomerOrder> search(OrderSearchRequest request, Collection<String> sellers);

    Map<Long, List<OrderLineResponse>> findLines(Collection<Long> orderIds);

    List<OrderEventResponse> findEvents(Long orderId);

    /** Cancelled orders whose stock product-service does not have back yet. */
    List<CustomerOrder> findUnreleased();

    void markReleased(Long orderId);

    OrderStatsResponse stats(Collection<String> sellers);

    /** Customers without orders are missing from the answer. */
    List<CustomerSummaryResponse> findCustomers(Collection<String> customers);

    /** The customers with most orders, among those whose name, phone number or login contains the query if there is one. */
    List<String> findBestCustomers(String query, int count);
}
