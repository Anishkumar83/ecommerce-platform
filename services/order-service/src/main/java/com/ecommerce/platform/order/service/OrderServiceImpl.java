package com.ecommerce.platform.order.service;

import java.util.stream.Collectors;
import java.util.Comparator;
import java.time.Instant;
import com.ecommerce.platform.order.dto.response.CustomerSummaryResponse;
import com.ecommerce.platform.order.dto.response.ReturnResponse;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.order.client.PartyClient;
import com.ecommerce.platform.order.constants.OrderStatus;
import com.ecommerce.platform.order.domain.CustomerOrder;
import com.ecommerce.platform.order.dto.request.CheckoutRequest;
import com.ecommerce.platform.order.dto.request.OrderSearchRequest;
import com.ecommerce.platform.order.dto.request.OrderStatusRequest;
import com.ecommerce.platform.order.dto.response.AddressResponse;
import com.ecommerce.platform.order.dto.response.OrderEventResponse;
import com.ecommerce.platform.order.dto.response.OrderLineResponse;
import com.ecommerce.platform.order.dto.response.OrderResponse;
import com.ecommerce.platform.order.dto.response.OrderStatsResponse;
import com.ecommerce.platform.order.exception.OrderException;
import com.ecommerce.platform.order.repository.OrderRepository;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Setter
@NoArgsConstructor
public class OrderServiceImpl implements OrderService {

    private static final String ALL_ORDERS = "ORDER_ALL";

    private OrderRepository orderRepository;
    private CheckoutService checkoutService;
    private PartyClient partyClient;
    private ReturnService returnService;
    private TransactionTemplate transactionTemplate;

    @Override
    public List<OrderResponse> checkout(CheckoutRequest request) {
        List<CustomerOrder> orders = checkoutService.place(request);
        Map<Long, List<OrderLineResponse>> lines = linesOf(orders);
        return orders.stream().map(o -> toResponse(o, lines.get(o.getId()), List.of())).toList();
    }

    @Override
    public PageResult<OrderResponse> findMine(OrderSearchRequest request) {
        return toResponses(orderRepository.findByCustomer(customer(), request.getPage(), request.getSize()));
    }

    @Override
    public OrderResponse getMine(String referenceId) {
        return withDetails(requireMine(referenceId));
    }

    @Override
    public OrderResponse cancelMine(String referenceId) {
        CustomerOrder order = requireMine(referenceId);
        if (!"PLACED".equals(order.getStatusCode()) || order.isExchange()) {
            throw OrderException.conflict("This order can no longer be cancelled.");
        }
        return change(order, OrderStatus.CANCELLED, null, "Cancelled by the customer", order.getVersion());
    }

    @Override
    public PageResult<OrderResponse> search(OrderSearchRequest request) {
        return toResponses(orderRepository.search(request, visibleSellers()));
    }

    @Override
    public OrderResponse getDetail(String referenceId) {
        return withDetails(requireVisible(referenceId));
    }

    @Override
    public OrderResponse updateStatus(OrderStatusRequest request) {
        CustomerOrder order = requireVisible(request.referenceId());
        if (!nextOf(order).contains(request.statusCode())) {
            throw OrderException.conflict("This order has moved on in the meantime. Reload it and try again.");
        }
        return change(order, request.statusCode(), blankToNull(request.trackingNumber()), blankToNull(request.note()), request.version());
    }

    @Override
    public OrderStatsResponse getStats() {
        return orderRepository.stats(visibleSellers());
    }

    @Override
    public List<CustomerSummaryResponse> getCustomers(List<String> userReferenceIds) {
        return orderRepository.findCustomers(userReferenceIds);
    }

    @Override
    public List<CustomerSummaryResponse> findCustomers(String query) {
        List<String> best = orderRepository.findBestCustomers(query, 5);
        return orderRepository.findCustomers(best).stream().sorted(Comparator.comparing(c -> best.indexOf(c.userReferenceId()))).toList();
    }

    private OrderResponse change(CustomerOrder order, OrderStatus status, String trackingNumber, String note, Long version) {
        String user = Caller.current().subject();
        transactionTemplate.executeWithoutResult(tx -> {
            orderRepository.updateStatus(order, status.name(), trackingNumber, user, version);
            orderRepository.addEvent(order.getId(), status.name(), note, user);
        });
        if (status == OrderStatus.CANCELLED) {
            checkoutService.releaseCancelled(order);
        }
        return withDetails(orderRepository.findByReferenceId(order.getReferenceId()).orElseThrow());
    }

    private static String customer() {
        String user = Caller.current().userReferenceId();
        if (user == null) {
            throw OrderException.invalid("Only a signed-in person has orders.");
        }
        return user;
    }

    private CustomerOrder requireMine(String referenceId) {
        String customer = customer();
        return orderRepository.findByReferenceId(referenceId).filter(o -> customer.equals(o.getCustomerUserReferenceId()))
                .orElseThrow(() -> OrderException.notFound("This order does not exist."));
    }

    private CustomerOrder requireVisible(String referenceId) {
        Set<String> sellers = visibleSellers();
        return orderRepository.findByReferenceId(referenceId).filter(o -> sellers == null || sellers.contains(o.getSellerPartyReferenceId()))
                .orElseThrow(() -> OrderException.notFound("This order does not exist, or it belongs to another seller."));
    }

    /** Null for staff, who see every seller. */
    private Set<String> visibleSellers() {
        return Caller.current().has(ALL_ORDERS) ? null : partyClient.findOwnSellers();
    }

    private Map<Long, List<OrderLineResponse>> linesOf(Collection<CustomerOrder> orders) {
        return orderRepository.findLines(orders.stream().map(CustomerOrder::getId).toList());
    }

    private PageResult<OrderResponse> toResponses(PageResult<CustomerOrder> found) {
        Map<Long, List<OrderLineResponse>> lines = linesOf(found.getContent());
        return found.map(o -> toResponse(o, lines.get(o.getId()), List.of()));
    }

    private OrderResponse withDetails(CustomerOrder order) {
        return toResponse(order, linesOf(List.of(order)).get(order.getId()), orderRepository.findEvents(order.getId()),
                returnService.returnableUntil(order), returnService.findByOrder(order));
    }

    /** A replacement cannot be cancelled: the customer has sent the goods back already. */
    private static Set<OrderStatus> nextOf(CustomerOrder order) {
        return OrderStatus.valueOf(order.getStatusCode()).next().stream().filter(s -> !order.isExchange() || s != OrderStatus.CANCELLED).collect(Collectors.toSet());
    }

    private static OrderResponse toResponse(CustomerOrder o, List<OrderLineResponse> lines, List<OrderEventResponse> events) {
        return toResponse(o, lines, events, null, List.of());
    }

    private static OrderResponse toResponse(CustomerOrder o, List<OrderLineResponse> lines, List<OrderEventResponse> events, Instant returnableUntil, List<ReturnResponse> returns) {
        return new OrderResponse(o.getReferenceId(), o.getCustomerLogin(), o.getSellerPartyReferenceId(), o.getSellerName(), o.getCurrencyCode(),
                o.getTotalAmount(), o.getPaymentMethod(), o.getStatusCode(), nextOf(o).stream().sorted().toList(),
                new AddressResponse(o.getRecipientName(), o.getPhone(), o.getAddressLine1(), o.getAddressLine2(), o.getCity(), o.getState(),
                        o.getPostalCode(), o.getCountryCode()),
                o.getTrackingNumber(), o.getVersion(), o.getCreatedAt(), o.getUpdatedAt(), lines, events, o.isExchange(), returnableUntil, returns,
                Caller.current().has(ALL_ORDERS) ? o.getCustomerUserReferenceId() : null);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
