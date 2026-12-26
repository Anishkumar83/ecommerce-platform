package com.ecommerce.platform.order.dto.response;

import java.time.Instant;

public record OrderEventResponse(String statusCode, String note, Instant createdAt, String createdBy) {
}
