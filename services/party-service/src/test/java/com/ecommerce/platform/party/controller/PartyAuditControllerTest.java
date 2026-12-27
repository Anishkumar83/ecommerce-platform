package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.exception.GlobalExceptionHandler;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.response.PartyAuditResponse;
import com.ecommerce.platform.party.service.PartyAuditService;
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
class PartyAuditControllerTest {

    @Mock private PartyAuditService partyAuditService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        PartyAuditController controller = new PartyAuditController();
        controller.setPartyAuditService(partyAuditService);
        controller.setPartyAccess(org.mockito.Mockito.mock(com.ecommerce.platform.party.security.PartyAccess.class));
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/party/audit" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void searchesAuditLog() throws Exception {
        when(partyAuditService.searchAudit(argThat(r -> r != null && "PARTY".equals(r.getEntityType())))).thenReturn(new PageResult<>(List.of(PartyAuditResponse.builder().referenceId("REF1").build()), 0, 10, 1L));
        call("/search", "{\"entityType\":\"PARTY\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));
    }

    @Test
    void acceptsMissingBody() throws Exception {
        when(partyAuditService.searchAudit(any())).thenReturn(new PageResult<>(List.of(PartyAuditResponse.builder().referenceId("REF1").build()), 0, 10, 1L));
        mockMvc.perform(post("/api/v1/party/audit/search").contentType(MediaType.APPLICATION_JSON)).andExpect(status().isOk());
    }

    @Test
    void hidesInternalErrorDetails() throws Exception {
        when(partyAuditService.searchAudit(any())).thenThrow(new IllegalStateException("secret table name"));
        call("/search", "{}").andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.message").value("An unexpected internal error occurred."));
    }
}
