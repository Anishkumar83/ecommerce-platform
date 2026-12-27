package com.ecommerce.platform.web.activity;

import java.time.Instant;

/**
 * Which activities to read, newest first. Everything is optional.
 *
 * @param before only older ones. Together with beforeKey, continues after that activity
 * @param query part of a person, organization or thing
 * @param actor exactly this login
 */
public record ActivityRequest(
        Instant before, String beforeKey, String byCode, String kindCode, String query, String actor, String organizationReferenceId, Integer size
) {
    public int limit() {
        return size != null && size > 0 ? Math.min(size, 100) : 30;
    }
}
