package com.ecommerce.platform.web.activity;

import java.util.List;

/** @param more whether there are older ones */
public record ActivityPage(List<Activity> items, boolean more) {
}
