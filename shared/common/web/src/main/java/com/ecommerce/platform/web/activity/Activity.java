package com.ecommerce.platform.web.activity;

import java.time.Instant;

/**
 * Something somebody did. Every service tells about its own part of the platform in this one shape.
 *
 * @param key tells apart what happened at the same moment. Send it back with the time to read on from here
 * @param byCode CUSTOMER, ORGANIZATION (by or for one), STAFF or OTHER
 * @param actor the login, or the name of a service
 * @param actorUserReferenceId only where the service knows it
 */
public record Activity(
        String key, Instant at, String kindCode, String eventCode, String byCode, String actor, String actorName, String actorUserReferenceId,
        String organizationReferenceId, String organizationName, String subjectReferenceId, String subjectName, String detail
) {
}
