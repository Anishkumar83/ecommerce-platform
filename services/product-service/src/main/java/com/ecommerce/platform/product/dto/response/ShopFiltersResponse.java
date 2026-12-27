package com.ecommerce.platform.product.dto.response;

import java.math.BigDecimal;
import java.util.List;

/**
 * What customers can narrow a search by.
 *
 * @param currencyCode null when the products have several currencies, and then the prices are null too
 */
public record ShopFiltersResponse(
        BigDecimal minPrice, BigDecimal maxPrice, String currencyCode, List<Filter> attributes
) {

    public record Filter(String referenceId, String name, List<Option> options) {
    }

    /** @param count products to expect, ignoring what is chosen within the same attribute */
    public record Option(String referenceId, String name, String colorHex, long count) {
    }
}
