package com.ecommerce.platform.order.repository;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.order.domain.ReturnRequest;
import com.ecommerce.platform.order.dto.request.CreateReturnRequest;
import com.ecommerce.platform.order.dto.request.OrderSearchRequest;
import com.ecommerce.platform.order.dto.response.OrderEventResponse;
import com.ecommerce.platform.order.dto.response.ReturnResponse;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface ReturnRepository {

    /** Waits for whoever else is changing this order, so that two returns cannot both take the last unit. */
    void lockOrder(Long orderId);

    void save(ReturnRequest request, List<CreateReturnRequest.Line> lines, String user);

    Optional<ReturnRequest> findByReferenceId(String referenceId);

    List<ReturnRequest> findByOrder(Long orderId);

    /** @param request query, status and paging, as for orders */
    PageResult<ReturnRequest> search(OrderSearchRequest request, Collection<String> sellers);

    Map<Long, List<ReturnResponse.Line>> findLines(Collection<Long> returnIds);

    List<OrderEventResponse> findEvents(Long returnId);

    void updateStatus(ReturnRequest request, String statusCode, String user, Long expectedVersion);

    void addEvent(Long returnId, String statusCode, String note, String user);

    /** Remembers that product-service may hold stock for this return. Counts as a change, so the version goes up. */
    void markHeld(ReturnRequest request, String user, Long expectedVersion);

    void clearHeld(Long id);

    /** The held stock goes over to the replacement order. */
    void setReplacement(Long id, Long orderId);

    void markRestock(Long id);

    void clearRestock(Long id);

    /** Returns that hold stock without needing it: refused, cancelled, or left halfway before the given time. */
    List<ReturnRequest> findHeldForNothing(Instant before);

    List<ReturnRequest> findToRestock();
}
