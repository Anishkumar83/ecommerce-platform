package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.response.PartyRelationResponse;
import com.ecommerce.platform.party.exception.GlobalExceptionHandler;
import com.ecommerce.platform.party.exception.OptimisticLockException;
import com.ecommerce.platform.party.service.PartyRelationService;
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
class PartyRelationControllerTest {

    @Mock private PartyRelationService partyRelationService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        PartyRelationController controller = new PartyRelationController();
        controller.setPartyRelationService(partyRelationService);
        controller.setPartyAccess(org.mockito.Mockito.mock(com.ecommerce.platform.party.security.PartyAccess.class));
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/party" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void createsAndReadsRelation() throws Exception {
        PartyRelationResponse relation = PartyRelationResponse.builder().referenceId("R1").build();
        when(partyRelationService.createRelation(any())).thenReturn(relation);
        when(partyRelationService.getDetail(any())).thenReturn(relation);
        call("/relation/create", "{\"fromPartyReferenceId\":\"P1\",\"fromRoleCode\":\"PARTNER\",\"toPartyReferenceId\":\"P2\",\"toRoleCode\":\"CREATOR\",\"relationCode\":\"MANAGES\"}").andExpect(status().isOk()).andExpect(jsonPath("$.data.referenceId").value("R1"));
        call("/relation/detail", "{\"referenceId\":\"R1\"}").andExpect(status().isOk()).andExpect(jsonPath("$.data.referenceId").value("R1"));
    }

    @Test
    void rejectsIncompletePayloads() throws Exception {
        call("/relation/create", "{}").andExpect(status().isBadRequest());
        call("/relation/status", "{\"referenceId\":\"R1\"}").andExpect(status().isBadRequest());
        verifyNoInteractions(partyRelationService);
    }

    @Test
    void mapsVersionConflictTo409() throws Exception {
        when(partyRelationService.updateStatus(any())).thenThrow(new OptimisticLockException("stale"));
        call("/relation/status", "{\"referenceId\":\"R1\",\"statusCode\":\"INACTIVE\",\"version\":1}").andExpect(status().isConflict());
    }

    @Test
    void searchesAndValidates() throws Exception {
        when(partyRelationService.searchRelations(any())).thenReturn(new PageResult<>(
                java.util.List.of(PartyRelationResponse.builder().build()), 0, 10, 1L));
        when(partyRelationService.validateRelation(any())).thenReturn(java.util.Map.of("valid", true));
        call("/relation/search", "{}").andExpect(jsonPath("$.data.totalElements").value(1));
        call("/relation/validate", "{\"fromPartyReferenceId\":\"P1\",\"fromRoleCode\":\"PARTNER\",\"toPartyReferenceId\":\"P2\",\"toRoleCode\":\"CREATOR\",\"relationCode\":\"MANAGES\"}").andExpect(jsonPath("$.data.valid").value(true));
    }
}
