package com.ecommerce.platform.order.controller;

import com.ecommerce.platform.order.service.ReturnService;
import com.ecommerce.platform.order.dto.response.CustomerSummaryResponse;
import com.ecommerce.platform.order.dto.response.ReturnResponse;
import com.ecommerce.platform.order.dto.request.CustomerSearchRequest;
import com.ecommerce.platform.order.dto.request.CustomerSummaryRequest;
import com.ecommerce.platform.order.dto.request.ReturnStatusRequest;
import com.ecommerce.platform.order.dto.request.CreateReturnRequest;
import com.ecommerce.platform.order.dto.request.CheckoutRequest;
import com.ecommerce.platform.order.dto.request.OrderReferenceRequest;
import com.ecommerce.platform.order.dto.request.OrderSearchRequest;
import com.ecommerce.platform.order.dto.request.OrderStatusRequest;
import com.ecommerce.platform.order.dto.response.OrderResponse;
import com.ecommerce.platform.order.dto.response.OrderStatsResponse;
import com.ecommerce.platform.order.service.OrderService;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.web.dto.response.PageDto;
import com.ecommerce.platform.web.security.RequiresPermission;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** /checkout and /mine are for the shop. The rest is the back office. */
@RestController
@RequestMapping("/api/v1/order")
@Setter
@NoArgsConstructor
public class OrderController {

    private OrderService orderService;
    private ReturnService returnService;

    @PostMapping("/checkout")
    @RequiresPermission("ORDER_PLACE")
    public ApiResponse<List<OrderResponse>> checkout(@Valid @RequestBody CheckoutRequest request) {
        return ApiResponse.success(orderService.checkout(request), "Order placed");
    }

    @PostMapping("/mine")
    @RequiresPermission("ORDER_PLACE")
    public ApiResponse<PageDto<OrderResponse>> mine(@RequestBody OrderSearchRequest request) {
        return ApiResponse.success(PageDto.from(orderService.findMine(request)), "Orders retrieved");
    }

    @PostMapping("/mine/detail")
    @RequiresPermission("ORDER_PLACE")
    public ApiResponse<OrderResponse> mineDetail(@Valid @RequestBody OrderReferenceRequest request) {
        return ApiResponse.success(orderService.getMine(request.referenceId()), "Order retrieved");
    }

    @PostMapping("/mine/cancel")
    @RequiresPermission("ORDER_PLACE")
    public ApiResponse<OrderResponse> mineCancel(@Valid @RequestBody OrderReferenceRequest request) {
        return ApiResponse.success(orderService.cancelMine(request.referenceId()), "Order cancelled");
    }

    @PostMapping("/mine/return/create")
    @RequiresPermission("ORDER_PLACE")
    public ApiResponse<ReturnResponse> mineReturnCreate(@Valid @RequestBody CreateReturnRequest request) {
        return ApiResponse.success(returnService.create(request), "Return requested");
    }

    @PostMapping("/mine/return/cancel")
    @RequiresPermission("ORDER_PLACE")
    public ApiResponse<ReturnResponse> mineReturnCancel(@Valid @RequestBody OrderReferenceRequest request) {
        return ApiResponse.success(returnService.cancelMine(request.referenceId()), "Return cancelled");
    }

    @PostMapping("/return/search")
    @RequiresPermission("ORDER_READ")
    public ApiResponse<PageDto<ReturnResponse>> returnSearch(@RequestBody OrderSearchRequest request) {
        return ApiResponse.success(PageDto.from(returnService.search(request)), "Returns retrieved");
    }

    @PostMapping("/return/detail")
    @RequiresPermission("ORDER_READ")
    public ApiResponse<ReturnResponse> returnDetail(@Valid @RequestBody OrderReferenceRequest request) {
        return ApiResponse.success(returnService.getDetail(request.referenceId()), "Return retrieved");
    }

    @PostMapping("/return/status")
    @RequiresPermission("ORDER_WRITE")
    public ApiResponse<ReturnResponse> returnStatus(@Valid @RequestBody ReturnStatusRequest request) {
        return ApiResponse.success(returnService.updateStatus(request), "Return updated");
    }

    /** Customers across all sellers, so only for staff. */
    @PostMapping("/customer/summary")
    @RequiresPermission({"ORDER_READ", "ORDER_ALL"})
    public ApiResponse<List<CustomerSummaryResponse>> customerSummary(@Valid @RequestBody CustomerSummaryRequest request) {
        return ApiResponse.success(orderService.getCustomers(request.userReferenceIds()), "Customers retrieved");
    }

    @PostMapping("/customer/search")
    @RequiresPermission({"ORDER_READ", "ORDER_ALL"})
    public ApiResponse<List<CustomerSummaryResponse>> customerSearch(@Valid @RequestBody CustomerSearchRequest request) {
        return ApiResponse.success(orderService.findCustomers(request.query()), "Customers retrieved");
    }

    @PostMapping("/search")
    @RequiresPermission("ORDER_READ")
    public ApiResponse<PageDto<OrderResponse>> search(@RequestBody OrderSearchRequest request) {
        return ApiResponse.success(PageDto.from(orderService.search(request)), "Orders retrieved");
    }

    @PostMapping("/detail")
    @RequiresPermission("ORDER_READ")
    public ApiResponse<OrderResponse> detail(@Valid @RequestBody OrderReferenceRequest request) {
        return ApiResponse.success(orderService.getDetail(request.referenceId()), "Order retrieved");
    }

    @PostMapping("/stats")
    @RequiresPermission("ORDER_READ")
    public ApiResponse<OrderStatsResponse> stats() {
        return ApiResponse.success(orderService.getStats(), "Order figures retrieved");
    }

    @PostMapping("/status")
    @RequiresPermission("ORDER_WRITE")
    public ApiResponse<OrderResponse> status(@Valid @RequestBody OrderStatusRequest request) {
        return ApiResponse.success(orderService.updateStatus(request), "Order updated");
    }
}
