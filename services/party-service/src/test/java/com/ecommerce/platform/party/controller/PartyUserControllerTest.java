package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.exception.GlobalExceptionHandler;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.response.PartyUserResponse;
import com.ecommerce.platform.party.exception.IdentityIntegrationException;
import com.ecommerce.platform.party.exception.ResourceAlreadyExistsException;
import com.ecommerce.platform.party.service.PartyUserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class PartyUserControllerTest {

    @Mock private PartyUserService partyUserService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        PartyUserController controller = new PartyUserController();
        controller.setPartyUserService(partyUserService);
        controller.setPartyAccess(org.mockito.Mockito.mock(com.ecommerce.platform.party.security.PartyAccess.class));
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/party/user" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void associatesUser() throws Exception {
        when(partyUserService.associateUser(any())).thenReturn(PartyUserResponse.builder().userReferenceId("USR1").build());
        call("/associate", "{\"partyReferenceId\":\"PTY1\",\"userReferenceId\":\"USR1\",\"relationCode\":\"OWNER\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.data.userReferenceId").value("USR1"));
    }

    @Test
    void rejectsUnknownRelationCode() throws Exception {
        call("/associate", "{\"partyReferenceId\":\"PTY1\",\"userReferenceId\":\"USR1\",\"relationCode\":\"BOSS\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        verifyNoInteractions(partyUserService);
    }

    @Test
    void mapsDuplicateAndIdentityOutage() throws Exception {
        when(partyUserService.associateUser(any())).thenThrow(new ResourceAlreadyExistsException("dup"))
                .thenThrow(new IdentityIntegrationException("identity down", new RuntimeException()));
        call("/associate", "{\"partyReferenceId\":\"PTY1\",\"userReferenceId\":\"USR1\",\"relationCode\":\"OWNER\"}").andExpect(status().isConflict());
        call("/associate", "{\"partyReferenceId\":\"PTY1\",\"userReferenceId\":\"USR1\",\"relationCode\":\"OWNER\"}").andExpect(status().isBadGateway());
    }

    @Test
    void unassociatesUser() throws Exception {
        when(partyUserService.unassociateUser(any())).thenReturn(PartyUserResponse.builder().activeCode("INACTV").build());
        call("/unassociate", "{\"partyReferenceId\":\"PTY1\",\"userReferenceId\":\"USR1\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.data.activeCode").value("INACTV"));
    }

    @Test
    void searchesUsers() throws Exception {
        when(partyUserService.searchPartyUsers(any())).thenReturn(new PageResult<>(List.of(PartyUserResponse.builder().referenceId("REF1").build()), 0, 10, 1L));
        call("/search", "{}").andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));
    }
}
