package com.ecommerce.platform.order.dto.response;

public record AddressResponse(
        String recipientName, String phone, String line1, String line2, String city, String state, String postalCode, String countryCode
) {
}
