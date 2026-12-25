package com.ecommerce.platform.party.service;

import com.ecommerce.platform.party.dto.request.AssignPartyRoleRequest;
import com.ecommerce.platform.party.dto.request.RevokePartyRoleRequest;
import com.ecommerce.platform.party.dto.response.PartyRoleResponse;

import java.util.List;

public interface PartyRoleService {

    PartyRoleResponse assignRole(AssignPartyRoleRequest request);

    PartyRoleResponse revokeRole(RevokePartyRoleRequest request);

    List<PartyRoleResponse> getPartyRoles(String partyReferenceId);

    List<PartyRoleResponse> getActivePartyRoles(String partyReferenceId);
}
