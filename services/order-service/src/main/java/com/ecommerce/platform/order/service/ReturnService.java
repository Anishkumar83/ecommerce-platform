package com.ecommerce.platform.order.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.order.domain.CustomerOrder;
import com.ecommerce.platform.order.dto.request.CreateReturnRequest;
import com.ecommerce.platform.order.dto.request.OrderSearchRequest;
import com.ecommerce.platform.order.dto.request.ReturnStatusRequest;
import com.ecommerce.platform.order.dto.response.ReturnResponse;

import java.time.Instant;
import java.util.List;

/** Goods that customers send back, for their money or for another size. */
public interface ReturnService {

    ReturnResponse create(CreateReturnRequest request);

    ReturnResponse cancelMine(String referenceId);

    PageResult<ReturnResponse> search(OrderSearchRequest request);

    ReturnResponse getDetail(String referenceId);

    ReturnResponse updateStatus(ReturnStatusRequest request);

    List<ReturnResponse> findByOrder(CustomerOrder order);

    /** Until when goods of this order can be sent back, or null while they cannot. */
    Instant returnableUntil(CustomerOrder order);

    /** Finishes what a crash or a service that was down left halfway. */
    void finishLooseEnds();
}
