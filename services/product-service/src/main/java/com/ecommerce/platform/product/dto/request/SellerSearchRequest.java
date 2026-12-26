package com.ecommerce.platform.product.dto.request;

/** @param query part of a seller's name, or empty for the first hundred */
public record SellerSearchRequest(String query) {
}
