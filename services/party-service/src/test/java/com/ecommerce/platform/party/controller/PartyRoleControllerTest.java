package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.dto.response.PartyRoleResponse;
import com.ecommerce.platform.party.exception.GlobalExceptionHandler;
import com.ecommerce.platform.party.exception.OptimisticLockException;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.service.PartyRoleService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class PartyRoleControllerTest {

    @Mock private PartyRoleService partyRoleService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        PartyRoleController controller = new PartyRoleController();
        controller.setPartyRoleService(partyRoleService);
        controller.setPartyAccess(org.mockito.Mockito.mock(com.ecommerce.platform.party.security.PartyAccess.class));
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/party" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void assignsAndListsRoles() throws Exception {
        PartyRoleResponse role = PartyRoleResponse.builder().roleCode("SELLER").build();
        when(partyRoleService.assignRole(any())).thenReturn(role);
        when(partyRoleService.getPartyRoles("P1")).thenReturn(java.util.List.of(role));
        call("/role/assign", "{\"partyReferenceId\":\"P1\",\"roleCode\":\"SELLER\"}").andExpect(status().isOk()).andExpect(jsonPath("$.data.roleCode").value("SELLER"));
        call("/role/list", "{\"partyReferenceId\":\"P1\"}").andExpect(jsonPath("$.data[0].roleCode").value("SELLER"));
    }

    @Test
    void rejectsUnknownRole() throws Exception {
        call("/role/assign", "{\"partyReferenceId\":\"P1\",\"roleCode\":\"KING\"}").andExpect(status().isBadRequest());
        verifyNoInteractions(partyRoleService);
    }

    @Test
    void mapsRevokeFailures() throws Exception {
        when(partyRoleService.revokeRole(any())).thenThrow(new PartyNotFoundException("missing"))
                .thenThrow(new OptimisticLockException("stale"));
        call("/role/revoke", "{\"partyReferenceId\":\"P1\",\"roleCode\":\"SELLER\"}").andExpect(status().isNotFound());
        call("/role/revoke", "{\"partyReferenceId\":\"P1\",\"roleCode\":\"SELLER\"}").andExpect(status().isConflict());
    }
}
