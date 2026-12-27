package com.ecommerce.platform.order.dto.response;

import java.util.List;
import java.util.Map;

/**
 * @param daily orders on each of the last 30 days, oldest first
 * @param sales value of orders from those days that were not cancelled, less what was paid back, per currency
 * @param topProducts most units in those orders
 * @param returnsWaiting returns that need an answer or a refund
 */
public record OrderStatsResponse(
        Map<String, Long> byStatus, List<DailyOrders> daily, List<CurrencyTotal> sales, List<TopProduct> topProducts, long returnsWaiting
) {
}
