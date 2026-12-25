package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.dto.request.AssignPartyRoleRequest;
import com.ecommerce.platform.party.dto.request.ListPartyRolesRequest;
import com.ecommerce.platform.party.dto.request.RevokePartyRoleRequest;
import com.ecommerce.platform.party.dto.response.ApiResponse;
import com.ecommerce.platform.party.dto.response.PartyRoleResponse;
import com.ecommerce.platform.party.service.PartyRoleService;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/party/role")
@Setter
@NoArgsConstructor
public class PartyRoleController {

    private PartyRoleService partyRoleService;

    @PostMapping("/assign")
    public ApiResponse<PartyRoleResponse> assignRole(@Valid @RequestBody AssignPartyRoleRequest request) {
        log.info("REST POST /api/v1/party/role/assign: party={}, role={}", request.getPartyReferenceId(), request.getRoleCode());
        PartyRoleResponse response = partyRoleService.assignRole(request);
        return ApiResponse.success(response, "Role assigned successfully");
    }

    @PostMapping("/revoke")
    public ApiResponse<PartyRoleResponse> revokeRole(@Valid @RequestBody RevokePartyRoleRequest request) {
        log.info("REST POST /api/v1/party/role/revoke: party={}, role={}", request.getPartyReferenceId(), request.getRoleCode());
        PartyRoleResponse response = partyRoleService.revokeRole(request);
        return ApiResponse.success(response, "Role revoked successfully");
    }

    @PostMapping("/list")
    public ApiResponse<List<PartyRoleResponse>> listRoles(@Valid @RequestBody ListPartyRolesRequest request) {
        log.debug("REST POST /api/v1/party/role/list: party={}", request.getPartyReferenceId());
        List<PartyRoleResponse> response = partyRoleService.getPartyRoles(request.getPartyReferenceId());
        return ApiResponse.success(response, "Roles retrieved successfully");
    }
}
