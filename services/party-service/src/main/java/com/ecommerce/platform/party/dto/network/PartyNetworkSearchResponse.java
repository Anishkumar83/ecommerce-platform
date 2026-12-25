package com.ecommerce.platform.party.dto.network;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PartyNetworkSearchResponse {
    private List<NetworkNodeDto> nodes;
    private List<NetworkEdgeDto> edges;
    private int totalNodes;
    private int totalEdges;
}
