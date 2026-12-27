package com.ecommerce.platform.order.dto.response;

import java.time.LocalDate;

public record DailyOrders(LocalDate day, long orders) {
}
