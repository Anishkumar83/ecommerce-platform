package com.ecommerce.platform.order.dto.response;

import java.time.Instant;
import java.util.List;

/**
 * What the orders say about a customer.
 *
 * @param name and address as on the latest order
 * @param orders without cancelled ones, and without replacements for returned goods
 * @param spent orders that were not cancelled, less what was paid back
 */
public record CustomerSummaryResponse(
        String userReferenceId, String login, String name, AddressResponse address, long orders, long cancelled, long returns,
        List<CurrencyTotal> spent, Instant firstOrderAt, Instant lastOrderAt
) {
}
