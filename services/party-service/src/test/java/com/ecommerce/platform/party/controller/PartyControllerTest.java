package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.dto.request.CreatePartyRequest;
import com.ecommerce.platform.party.dto.response.PartyResponse;
import com.ecommerce.platform.party.dto.response.PartyStatsResponse;
import com.ecommerce.platform.party.exception.GlobalExceptionHandler;
import com.ecommerce.platform.party.service.PartyService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("PartyController MockMvc Tests")
class PartyControllerTest {

    @Mock
    private PartyService partyService;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        PartyController controller = new PartyController();
        controller.setPartyService(partyService);
        controller.setPartyAccess(org.mockito.Mockito.mock(com.ecommerce.platform.party.security.PartyAccess.class));
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("POST /api/v1/party/create creates a party successfully")
    void testCreatePartyEndpoint() throws Exception {
        CreatePartyRequest request = CreatePartyRequest.builder()
                .typeCode("PERSON")
                .displayName("John Developer")
                .legalName("John Developer")
                .build();

        PartyResponse response = PartyResponse.builder()
                .referenceId("PTY20260926001")
                .typeCode("PERSON")
                .displayName("John Developer")
                .statusCode("DRAFT")
                .activeCode("ACTV")
                .build();

        when(partyService.createParty(any(CreatePartyRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/party/create")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.referenceId").value("PTY20260926001"))
                .andExpect(jsonPath("$.data.displayName").value("John Developer"));
    }

    @Test
    @DisplayName("POST /api/v1/party/create rejects invalid payload")
    void testCreatePartyValidationFailure() throws Exception {
        CreatePartyRequest invalidRequest = CreatePartyRequest.builder()
                .typeCode("INVALID_TYPE") // Invalid enum
                .displayName("")          // Blank name
                .build();

        mockMvc.perform(post("/api/v1/party/create")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
    }

    @Test
    @DisplayName("POST /api/v1/party/stats returns telemetry metrics")
    void testGetStatsEndpoint() throws Exception {
        PartyStatsResponse stats = PartyStatsResponse.builder()
                .totalParties(12L)
                .totalPersons(8L)
                .totalEntities(4L)
                .totalActive(10L)
                .pendingKyc(2L)
                .draftParties(1L)
                .roleDistribution(Map.of("CREATOR", 5L))
                .statusDistribution(Map.of("ACTIVE", 10L))
                .build();

        when(partyService.getPartyStats()).thenReturn(stats);

        mockMvc.perform(post("/api/v1/party/stats")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalParties").value(12))
                .andExpect(jsonPath("$.data.totalPersons").value(8));
    }
}
