package com.ecommerce.platform.product.dto.response;

import java.time.LocalDate;

/** Units added and removed on one day. */
public record DailyStockChange(
        LocalDate day, long stockIn, long stockOut
) {
}
