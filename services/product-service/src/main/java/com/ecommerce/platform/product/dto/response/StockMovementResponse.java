package com.ecommerce.platform.product.dto.response;

import java.time.Instant;

public record StockMovementResponse(
        String referenceId, int quantityChange, int quantityAfter, String reasonCode, String note, Instant createdAt, String createdBy, String sizeCode
) {
}
