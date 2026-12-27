package com.ecommerce.platform.order.service;

import com.ecommerce.platform.order.client.ProductClient;
import com.ecommerce.platform.order.client.ProductClient.ReservedLine;
import com.ecommerce.platform.order.constants.ReferenceIdPrefix;
import com.ecommerce.platform.order.domain.Checkout;
import com.ecommerce.platform.order.domain.CustomerOrder;
import com.ecommerce.platform.order.dto.request.CheckoutRequest;
import com.ecommerce.platform.order.dto.response.OrderLineResponse;
import com.ecommerce.platform.order.exception.OrderException;
import com.ecommerce.platform.order.repository.OrderRepository;
import com.ecommerce.platform.order.util.ReferenceIdGenerator;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Stock lives in product-service, so placing an order spans two databases. The checkout row is
 * committed as PENDING before any stock is taken. Whatever goes wrong afterwards, even this process
 * dying, leaves a row behind that says which stock has to go back.
 */
@Slf4j
@Setter
@NoArgsConstructor
public class CheckoutServiceImpl implements CheckoutService {

    /** Much longer than a checkout can take, given the client timeouts. */
    private static final Duration STUCK_AFTER = Duration.ofMinutes(5);

    private OrderRepository orderRepository;
    private ProductClient productClient;
    private TransactionTemplate transactionTemplate;

    @Override
    public List<CustomerOrder> place(CheckoutRequest request) {
        Caller caller = Caller.current();
        if (caller.userReferenceId() == null) {
            throw OrderException.invalid("Only a signed-in person can place an order.");
        }
        String customer = caller.userReferenceId();
        Checkout checkout = orderRepository.startCheckout(ReferenceIdGenerator.generate(ReferenceIdPrefix.CHECKOUT), customer, request.requestId())
                .orElse(null);
        if (checkout == null) {
            return ordersOfEarlierRequest(customer, request.requestId());
        }
        try {
            List<ReservedLine> reserved = productClient.reserve(checkout.referenceId(), request.address().postalCode(), request.lines());
            return transactionTemplate.execute(tx -> complete(checkout, caller, request.address(), reserved));
        } catch (RuntimeException ex) {
            undo(checkout);
            throw ex;
        }
    }

    private List<CustomerOrder> ordersOfEarlierRequest(String customer, String requestId) {
        Checkout earlier = orderRepository.findCheckout(customer, requestId).orElseThrow();
        return switch (earlier.statusCode()) {
            case "COMPLETED" -> orderRepository.findByCheckout(earlier.id());
            case "PENDING" -> throw OrderException.unavailable("This order is still being placed. Look at your orders in a moment.", null);
            default -> throw OrderException.conflict("This order did not go through and nothing was bought. Try again.");
        };
    }

    private List<CustomerOrder> complete(Checkout checkout, Caller caller, CheckoutRequest.Address address, List<ReservedLine> reserved) {
        if (!orderRepository.moveCheckout(checkout.id(), "PENDING", "COMPLETED")) {
            throw OrderException.unavailable("Placing your order took too long, so it was undone. Nothing was bought. Try again.", null);
        }
        Map<String, List<ReservedLine>> parcels = reserved.stream()
                .collect(Collectors.groupingBy(l -> l.sellerPartyReferenceId() + "|" + l.currencyCode(), LinkedHashMap::new, Collectors.toList()));
        List<CustomerOrder> orders = new ArrayList<>();
        for (List<ReservedLine> lines : parcels.values()) {
            ReservedLine first = lines.getFirst();
            CustomerOrder order = orderRepository.save(CustomerOrder.builder()
                    .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.ORDER))
                    .checkoutId(checkout.id())
                    .customerUserReferenceId(caller.userReferenceId())
                    .customerLogin(caller.subject())
                    .sellerPartyReferenceId(first.sellerPartyReferenceId())
                    .sellerName(first.sellerName())
                    .currencyCode(first.currencyCode())
                    .totalAmount(lines.stream().map(l -> l.price().multiply(BigDecimal.valueOf(l.quantity()))).reduce(BigDecimal.ZERO, BigDecimal::add))
                    .paymentMethod("ON_DELIVERY")
                    .statusCode("PLACED")
                    .recipientName(address.recipientName().trim())
                    .phone(address.phone().trim())
                    .addressLine1(address.line1().trim())
                    .addressLine2(address.line2())
                    .city(address.city().trim())
                    .state(address.state())
                    .postalCode(address.postalCode().trim())
                    .countryCode(address.countryCode())
                    .updatedBy(caller.subject())
                    .build(), lines.stream()
                    .map(l -> new OrderLineResponse(l.productReferenceId(), l.name(), l.sku(), l.imageReferenceId(), l.price(), l.quantity(), l.sizeCode(), l.quantity())).toList());
            orderRepository.addEvent(order.getId(), "PLACED", null, caller.subject());
            orders.add(order);
        }
        return orders;
    }

    /** Also runs when taking the stock seemed to fail: after a timeout, product-service may have taken it anyway. */
    private void undo(Checkout checkout) {
        try {
            boolean mine = "UNDOING".equals(checkout.statusCode()) || orderRepository.moveCheckout(checkout.id(), "PENDING", "UNDOING");
            if (mine) {
                productClient.release(checkout.referenceId(), null);
                orderRepository.moveCheckout(checkout.id(), "UNDOING", "FAILED");
            }
        } catch (RuntimeException ex) {
            log.warn("Checkout {} could not be undone yet, will retry: {}", checkout.referenceId(), ex.getMessage());
        }
    }

    @Override
    public void releaseCancelled(CustomerOrder order) {
        try {
            List<String> products = orderRepository.findLines(List.of(order.getId())).get(order.getId()).stream()
                    .map(OrderLineResponse::productReferenceId).toList();
            productClient.release(order.getCheckoutReferenceId(), products);
            orderRepository.markReleased(order.getId());
        } catch (RuntimeException ex) {
            log.warn("Stock of cancelled order {} could not be given back yet, will retry: {}", order.getReferenceId(), ex.getMessage());
        }
    }

    @Override
    @Scheduled(fixedDelayString = "PT1M", initialDelayString = "PT1M")
    public void finishLooseEnds() {
        orderRepository.findStuckCheckouts(Instant.now().minus(STUCK_AFTER)).forEach(this::undo);
        orderRepository.findUnreleased().forEach(this::releaseCancelled);
    }
}
