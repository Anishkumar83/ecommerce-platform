package com.ecommerce.platform.product.domain;

import com.ecommerce.platform.product.constants.SizeScale;

/**
 * What a category asks of its products, inherited settings included.
 *
 * @param audience WOMEN, MEN, CHOOSE, or null when it does not matter
 * @param scale null when its products have no sizes
 */
public record ProductRules(String audience, SizeScale scale) {
}
