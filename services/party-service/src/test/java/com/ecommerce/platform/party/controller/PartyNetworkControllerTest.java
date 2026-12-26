package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.dto.network.PartyNetworkSearchResponse;
import com.ecommerce.platform.party.exception.GlobalExceptionHandler;
import com.ecommerce.platform.party.service.PartyNetworkService;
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
class PartyNetworkControllerTest {

    @Mock private PartyNetworkService partyNetworkService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        PartyNetworkController controller = new PartyNetworkController();
        controller.setPartyNetworkService(partyNetworkService);
        controller.setPartyAccess(org.mockito.Mockito.mock(com.ecommerce.platform.party.security.PartyAccess.class));
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/party" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void searchAcceptsMissingBody() throws Exception {
        when(partyNetworkService.searchNetwork(any())).thenReturn(PartyNetworkSearchResponse.builder().build());
        mockMvc.perform(post("/api/v1/party/network/search").contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void rejectsIncompletePayloads() throws Exception {
        for (String path : java.util.List.of("/network/detail", "/network/validate", "/onboard")) {
            call(path, "{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        }
        verifyNoInteractions(partyNetworkService);
    }
}
