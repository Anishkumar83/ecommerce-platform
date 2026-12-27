package com.ecommerce.platform.product.dto.response;

import java.util.List;

/** @param undeliverable those of the products asked about that do not go there */
public record DeliveryCheckResponse(String pincode, String city, String state, List<String> undeliverable) {
}
