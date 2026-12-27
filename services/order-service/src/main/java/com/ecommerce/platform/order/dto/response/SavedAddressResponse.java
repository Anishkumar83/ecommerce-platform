package com.ecommerce.platform.order.dto.response;

public record SavedAddressResponse(String referenceId, Long version, boolean preferred, AddressResponse address) {
}
