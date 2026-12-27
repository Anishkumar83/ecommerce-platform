package com.ecommerce.platform.product.domain;

import java.time.Instant;
import java.util.List;

/**
 * @param areas names of the post offices, to suggest while an address is typed
 * @param checkedAt when India Post last confirmed it, null when it never has
 */
public record Pincode(String pincode, String city, String state, List<String> areas, Instant checkedAt) {
}
