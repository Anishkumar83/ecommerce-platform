package com.ecommerce.platform.order.dto.response;

import java.util.List;
import java.util.Map;

/**
 * @param daily orders on each of the last 30 days, oldest first
 * @param sales value of orders from those days that were not cancelled, per currency
 * @param topProducts most units in those orders
 */
public record OrderStatsResponse(
        Map<String, Long> byStatus, List<DailyOrders> daily, List<CurrencyTotal> sales, List<TopProduct> topProducts
) {
}
