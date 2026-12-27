package com.ecommerce.platform.product.domain;

/** The bytes of one picture, ready to send to a browser. */
public record ProductImage(String contentType, byte[] data) {
}
