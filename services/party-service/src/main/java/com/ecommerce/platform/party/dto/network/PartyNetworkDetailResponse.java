package com.ecommerce.platform.party.dto.network;

import com.ecommerce.platform.party.dto.response.PartyRelationResponse;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.dto.response.PartyRoleResponse;
import com.ecommerce.platform.party.dto.response.PartyUserResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PartyNetworkDetailResponse {
    private PartyResponse party;
    private List<PartyRoleResponse> roles;
    private List<PartyUserResponse> users;
    private List<PartyRelationResponse> incomingRelations;
    private List<PartyRelationResponse> outgoingRelations;
    private int directConnectedPartyCount;
    private int totalRelationsCount;
}
