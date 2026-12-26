package com.ecommerce.platform.order.dto.response;

import java.math.BigDecimal;

public record CurrencyTotal(String currencyCode, BigDecimal amount) {
}
