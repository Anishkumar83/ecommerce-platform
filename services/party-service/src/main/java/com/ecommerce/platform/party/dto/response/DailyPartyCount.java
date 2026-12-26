package com.ecommerce.platform.party.dto.response;

/** Parties added on one day, and the total at the end of it. {@code day} is yyyy-MM-dd. */
public record DailyPartyCount(String day, long added, long total) {
}
