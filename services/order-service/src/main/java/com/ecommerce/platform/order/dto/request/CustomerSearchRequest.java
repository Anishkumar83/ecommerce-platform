package com.ecommerce.platform.order.dto.request;

import jakarta.validation.constraints.Size;

/** @param query part of a name, a phone number or an email address. Empty for the customers with most orders */
public record CustomerSearchRequest(@Size(max = 100, message = "This search is too long") String query) {
}
