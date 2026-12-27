package com.ecommerce.platform.order.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.order.client.PartyClient;
import com.ecommerce.platform.order.client.ProductClient;
import com.ecommerce.platform.order.client.ProductClient.Goods;
import com.ecommerce.platform.order.constants.ReferenceIdPrefix;
import com.ecommerce.platform.order.constants.ReturnStatus;
import com.ecommerce.platform.order.domain.Checkout;
import com.ecommerce.platform.order.domain.CustomerOrder;
import com.ecommerce.platform.order.domain.ReturnRequest;
import com.ecommerce.platform.order.dto.request.CreateReturnRequest;
import com.ecommerce.platform.order.dto.request.OrderSearchRequest;
import com.ecommerce.platform.order.dto.request.ReturnStatusRequest;
import com.ecommerce.platform.order.dto.response.OrderEventResponse;
import com.ecommerce.platform.order.dto.response.OrderLineResponse;
import com.ecommerce.platform.order.dto.response.ReturnResponse;
import com.ecommerce.platform.order.exception.OrderException;
import com.ecommerce.platform.order.repository.OrderRepository;
import com.ecommerce.platform.order.repository.ReturnRepository;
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
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * An exchange holds the new size in product-service from the moment the seller agrees. That spans two databases, so
 * the return is marked before the stock is taken. Whatever goes wrong afterwards leaves a mark that says what to undo.
 */
@Slf4j
@Setter
@NoArgsConstructor
public class ReturnServiceImpl implements ReturnService {

    private static final Duration RETURN_WITHIN = Duration.ofDays(30);
    /** Much longer than agreeing to an exchange can take, given the client timeouts. */
    private static final Duration STUCK_AFTER = Duration.ofMinutes(5);

    private OrderRepository orderRepository;
    private ReturnRepository returnRepository;
    private ProductClient productClient;
    private PartyClient partyClient;
    private TransactionTemplate transactionTemplate;

    @Override
    public ReturnResponse create(CreateReturnRequest request) {
        CustomerOrder order = orderRepository.findByReferenceId(request.orderReferenceId())
                .filter(o -> o.getCustomerUserReferenceId().equals(Caller.current().userReferenceId()))
                .orElseThrow(() -> OrderException.notFound("This order does not exist."));
        Instant until = returnableUntil(order);
        if (until == null) {
            throw OrderException.conflict("You can send things back once the order has been delivered.");
        }
        if (until.isBefore(Instant.now())) {
            throw OrderException.conflict("This order can no longer be sent back. The " + RETURN_WITHIN.toDays() + " days are over.");
        }
        boolean exchange = "EXCHANGE".equals(request.kindCode());
        String user = Caller.current().subject();
        String reference = ReferenceIdGenerator.generate(ReferenceIdPrefix.RETURN);
        transactionTemplate.executeWithoutResult(tx -> {
            returnRepository.lockOrder(order.getId());
            BigDecimal refund = check(request.lines(), orderRepository.findLines(List.of(order.getId())).get(order.getId()), exchange);
            returnRepository.save(ReturnRequest.builder().referenceId(reference).orderId(order.getId()).kindCode(request.kindCode()).reasonCode(request.reasonCode())
                    .note(blankToNull(request.note())).refundAmount(exchange ? BigDecimal.ZERO : refund).build(), request.lines(), user);
            returnRepository.addEvent(returnRepository.findByReferenceId(reference).orElseThrow().getId(), "REQUESTED", blankToNull(request.note()), user);
        });
        return withDetails(returnRepository.findByReferenceId(reference).orElseThrow());
    }

    /** Returns what the chosen goods cost. */
    private static BigDecimal check(List<CreateReturnRequest.Line> wanted, List<OrderLineResponse> bought, boolean exchange) {
        if (wanted.stream().map(w -> w.productReferenceId() + "|" + w.sizeCode()).distinct().count() < wanted.size()) {
            throw OrderException.invalid("Each product can appear only once.");
        }
        BigDecimal worth = BigDecimal.ZERO;
        for (CreateReturnRequest.Line line : wanted) {
            OrderLineResponse item = bought.stream()
                    .filter(b -> b.productReferenceId().equals(line.productReferenceId()) && Objects.equals(b.sizeCode(), line.sizeCode())).findFirst()
                    .orElseThrow(() -> OrderException.invalid("One of these products is not part of the order."));
            if (line.quantity() > item.returnable()) {
                throw OrderException.conflict(item.returnable() == 0 ? item.productName() + " is already being sent back."
                        : "Only " + item.returnable() + " of " + item.productName() + " can still be sent back.");
            }
            if (exchange && item.sizeCode() == null) {
                throw OrderException.invalid(item.productName() + " has no sizes to choose from. Ask for your money back instead.");
            }
            if (exchange && (line.newSizeCode() == null || line.newSizeCode().equals(item.sizeCode()))) {
                throw OrderException.invalid("Choose another size for " + item.productName() + ".");
            }
            if (!exchange && line.newSizeCode() != null) {
                throw OrderException.invalid("A new size only goes with an exchange.");
            }
            worth = worth.add(item.unitPrice().multiply(BigDecimal.valueOf(line.quantity())));
        }
        return worth;
    }

    @Override
    public ReturnResponse cancelMine(String referenceId) {
        ReturnRequest request = returnRepository.findByReferenceId(referenceId)
                .filter(r -> r.getCustomerUserReferenceId().equals(Caller.current().userReferenceId()))
                .orElseThrow(() -> OrderException.notFound("This return does not exist."));
        if (!Set.of("REQUESTED", "APPROVED").contains(request.getStatusCode())) {
            throw OrderException.conflict("This return can no longer be cancelled.");
        }
        return drop(request, ReturnStatus.CANCELLED, null, request.getVersion());
    }

    @Override
    public PageResult<ReturnResponse> search(OrderSearchRequest request) {
        PageResult<ReturnRequest> found = returnRepository.search(request, visibleSellers());
        Map<Long, List<ReturnResponse.Line>> lines = linesOf(found.getContent());
        return found.map(r -> toResponse(r, lines.get(r.getId()), List.of()));
    }

    @Override
    public ReturnResponse getDetail(String referenceId) {
        return withDetails(requireVisible(referenceId));
    }

    @Override
    public ReturnResponse updateStatus(ReturnStatusRequest request) {
        ReturnRequest found = requireVisible(request.referenceId());
        if (!ReturnStatus.valueOf(found.getStatusCode()).next(found.isExchange()).contains(request.statusCode())) {
            throw OrderException.conflict("This return has moved on in the meantime. Reload it and try again.");
        }
        String note = blankToNull(request.note());
        if (request.statusCode() == ReturnStatus.REJECTED) {
            if (note == null) {
                throw OrderException.invalid("Tell the customer why.");
            }
            return drop(found, ReturnStatus.REJECTED, note, request.version());
        }
        if (request.statusCode() == ReturnStatus.APPROVED && found.isExchange()) {
            return approveExchange(found, note, request.version());
        }
        boolean goodsAreBack = "APPROVED".equals(found.getStatusCode());
        String user = Caller.current().subject();
        transactionTemplate.executeWithoutResult(tx -> {
            move(found, request.statusCode(), note, request.version(), user);
            if (goodsAreBack && Boolean.TRUE.equals(request.sellable())) {
                returnRepository.markRestock(found.getId());
            }
            if (goodsAreBack && found.isExchange()) {
                returnRepository.setReplacement(found.getId(), sendReplacement(found, user));
            }
        });
        if (goodsAreBack && Boolean.TRUE.equals(request.sellable())) {
            restock(found);
        }
        return withDetails(returnRepository.findByReferenceId(found.getReferenceId()).orElseThrow());
    }

    private ReturnResponse approveExchange(ReturnRequest found, String note, Long version) {
        String user = Caller.current().subject();
        returnRepository.markHeld(found, user, version);
        try {
            productClient.hold(found.getReferenceId(), linesOf(List.of(found)).get(found.getId()).stream()
                    .map(l -> new Goods(l.productReferenceId(), l.newSizeCode(), l.quantity())).toList());
            transactionTemplate.executeWithoutResult(tx -> move(found, ReturnStatus.APPROVED, note, version + 1, user));
        } catch (RuntimeException ex) {
            release(found);
            throw ex;
        }
        return withDetails(returnRepository.findByReferenceId(found.getReferenceId()).orElseThrow());
    }

    /** An order like any other, so that it is packed, shipped and followed in the same way. The stock is held under the same reference already. */
    private Long sendReplacement(ReturnRequest found, String user) {
        CustomerOrder first = orderRepository.findByReferenceId(found.getOrderReferenceId()).orElseThrow();
        Checkout checkout = orderRepository.startCheckout(found.getReferenceId(), first.getCustomerUserReferenceId(), found.getReferenceId()).orElseThrow();
        orderRepository.moveCheckout(checkout.id(), "PENDING", "COMPLETED");
        CustomerOrder order = orderRepository.save(CustomerOrder.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.ORDER))
                .checkoutId(checkout.id())
                .customerUserReferenceId(first.getCustomerUserReferenceId())
                .customerLogin(first.getCustomerLogin())
                .sellerPartyReferenceId(first.getSellerPartyReferenceId())
                .sellerName(first.getSellerName())
                .currencyCode(first.getCurrencyCode())
                .totalAmount(BigDecimal.ZERO)
                .paymentMethod(first.getPaymentMethod())
                .statusCode("PLACED")
                .recipientName(first.getRecipientName())
                .phone(first.getPhone())
                .addressLine1(first.getAddressLine1())
                .addressLine2(first.getAddressLine2())
                .city(first.getCity())
                .state(first.getState())
                .postalCode(first.getPostalCode())
                .countryCode(first.getCountryCode())
                .exchange(true)
                .updatedBy(user)
                .build(), linesOf(List.of(found)).get(found.getId()).stream()
                .map(l -> new OrderLineResponse(l.productReferenceId(), l.productName(), l.sku(), l.imageReferenceId(), l.unitPrice(), l.quantity(), l.newSizeCode(), l.quantity())).toList());
        orderRepository.addEvent(order.getId(), "PLACED", "Replaces what you sent back", user);
        return order.getId();
    }

    /** Ends a return without goods changing hands. */
    private ReturnResponse drop(ReturnRequest request, ReturnStatus status, String note, Long version) {
        transactionTemplate.executeWithoutResult(tx -> move(request, status, note, version, Caller.current().subject()));
        if (request.isExchange() && "APPROVED".equals(request.getStatusCode())) {
            release(request);
        }
        return withDetails(returnRepository.findByReferenceId(request.getReferenceId()).orElseThrow());
    }

    private void move(ReturnRequest request, ReturnStatus status, String note, Long version, String user) {
        returnRepository.updateStatus(request, status.name(), user, version);
        returnRepository.addEvent(request.getId(), status.name(), note, user);
    }

    private void release(ReturnRequest request) {
        try {
            productClient.release(request.getReferenceId(), null);
            returnRepository.clearHeld(request.getId());
        } catch (RuntimeException ex) {
            log.warn("Stock held for return {} could not be given back yet, will retry: {}", request.getReferenceId(), ex.getMessage());
        }
    }

    private void restock(ReturnRequest request) {
        try {
            productClient.takeBack(request.getReferenceId(), linesOf(List.of(request)).get(request.getId()).stream()
                    .map(l -> new Goods(l.productReferenceId(), l.sizeCode(), l.quantity())).toList());
            returnRepository.clearRestock(request.getId());
        } catch (RuntimeException ex) {
            log.warn("Goods of return {} are not in stock yet, will retry: {}", request.getReferenceId(), ex.getMessage());
        }
    }

    @Override
    @Scheduled(fixedDelayString = "PT1M", initialDelayString = "PT1M")
    public void finishLooseEnds() {
        returnRepository.findHeldForNothing(Instant.now().minus(STUCK_AFTER)).forEach(this::release);
        returnRepository.findToRestock().forEach(this::restock);
    }

    @Override
    public List<ReturnResponse> findByOrder(CustomerOrder order) {
        return returnRepository.findByOrder(order.getId()).stream().map(this::withDetails).toList();
    }

    @Override
    public Instant returnableUntil(CustomerOrder order) {
        return !"DELIVERED".equals(order.getStatusCode()) ? null : orderRepository.findEvents(order.getId()).stream()
                .filter(e -> "DELIVERED".equals(e.statusCode())).findFirst().map(e -> e.createdAt().plus(RETURN_WITHIN)).orElse(null);
    }

    private Set<String> visibleSellers() {
        return Caller.current().has("ORDER_ALL") ? null : partyClient.findOwnSellers();
    }

    private ReturnRequest requireVisible(String referenceId) {
        Set<String> sellers = visibleSellers();
        return returnRepository.findByReferenceId(referenceId).filter(r -> sellers == null || sellers.contains(r.getSellerPartyReferenceId()))
                .orElseThrow(() -> OrderException.notFound("This return does not exist, or it belongs to another seller."));
    }

    private Map<Long, List<ReturnResponse.Line>> linesOf(Collection<ReturnRequest> requests) {
        return returnRepository.findLines(requests.stream().map(ReturnRequest::getId).toList());
    }

    private ReturnResponse withDetails(ReturnRequest r) {
        return toResponse(r, linesOf(List.of(r)).get(r.getId()), returnRepository.findEvents(r.getId()));
    }

    private static ReturnResponse toResponse(ReturnRequest r, List<ReturnResponse.Line> lines, List<OrderEventResponse> events) {
        return new ReturnResponse(r.getReferenceId(), r.getOrderReferenceId(), r.getCustomerName(), r.getSellerName(), r.getCurrencyCode(), r.getKindCode(), r.getReasonCode(),
                r.getNote(), r.getStatusCode(), ReturnStatus.valueOf(r.getStatusCode()).next(r.isExchange()).stream().sorted().toList(), r.getRefundAmount(),
                r.getReplacementOrderReferenceId(), r.getVersion(), r.getCreatedAt(), r.getUpdatedAt(), lines, events);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
