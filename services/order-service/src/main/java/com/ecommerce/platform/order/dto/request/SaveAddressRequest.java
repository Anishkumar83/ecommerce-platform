package com.ecommerce.platform.order.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/**
 * @param referenceId null for a new address
 * @param version of the address being changed. Null for a new one
 * @param preferred whether checkout starts with it. The first address always is, and the preferred one stays it until another takes over
 */
public record SaveAddressRequest(String referenceId, Long version, @NotNull(message = "Enter an address") @Valid CheckoutRequest.Address address, boolean preferred) {
}
