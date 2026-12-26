package com.ecommerce.platform.party.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;
import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PartyStatsResponse {
    private long totalParties;
    private long totalPersons;
    private long totalEntities;
    private long totalActive;
    private long pendingKyc;
    private long draftParties;
    private Map<String, Long> roleDistribution;
    private Map<String, Long> statusDistribution;
    /** The last 30 days, oldest first, with quiet days as zeros. */
    private List<DailyPartyCount> dailyGrowth;
}
