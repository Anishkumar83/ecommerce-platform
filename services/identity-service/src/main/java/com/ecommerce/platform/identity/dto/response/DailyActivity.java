package com.ecommerce.platform.identity.dto.response;

/** One calendar day of sign-ins and access changes. {@code day} is yyyy-MM-dd. */
public record DailyActivity(String day, long signIns, long failedSignIns, long changes) {
}
