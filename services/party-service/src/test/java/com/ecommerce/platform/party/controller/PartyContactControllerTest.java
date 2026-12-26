package com.ecommerce.platform.party.controller;

import com.ecommerce.platform.party.exception.GlobalExceptionHandler;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.party.dto.response.PartyContactResponse;
import com.ecommerce.platform.party.exception.OptimisticLockException;
import com.ecommerce.platform.party.exception.PartyNotFoundException;
import com.ecommerce.platform.party.service.PartyContactService;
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
class PartyContactControllerTest {

    @Mock private PartyContactService partyContactService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        PartyContactController controller = new PartyContactController();
        controller.setPartyContactService(partyContactService);
        controller.setPartyAccess(org.mockito.Mockito.mock(com.ecommerce.platform.party.security.PartyAccess.class));
        mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private ResultActions call(String path, String json) throws Exception {
        return mockMvc.perform(post("/api/v1/party/contact" + path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void savesAndReturnsEnvelope() throws Exception {
        when(partyContactService.saveContact(any())).thenReturn(PartyContactResponse.builder().referenceId("REF1").build());
        call("/save", "{\"partyReferenceId\":\"PTY1\",\"contactType\":\"EMAIL\",\"contactValue\":\"a@b.c\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.referenceId").value("REF1"));
    }

    @Test
    void rejectsInvalidPayload() throws Exception {
        call("/save", "{\"partyReferenceId\":\"PTY1\",\"contactType\":\"FAX\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        verifyNoInteractions(partyContactService);
    }

    @Test
    void mapsVersionConflictTo409() throws Exception {
        when(partyContactService.saveContact(any())).thenThrow(new OptimisticLockException("stale"));
        call("/save", "{\"partyReferenceId\":\"PTY1\",\"contactType\":\"EMAIL\",\"contactValue\":\"a@b.c\"}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false)).andExpect(jsonPath("$.code").value("OPTIMISTIC_LOCK_CONFLICT"));
    }

    @Test
    void deletesAndMapsUnknownReferenceTo404() throws Exception {
        call("/delete", "{\"referenceId\":\"REF1\"}").andExpect(status().isOk());
        doThrow(new PartyNotFoundException("missing")).when(partyContactService).deleteContact(any());
        call("/delete", "{\"referenceId\":\"REF2\"}").andExpect(status().isNotFound());
    }

    @Test
    void searchesWithPaging() throws Exception {
        when(partyContactService.searchPartyContacts(any())).thenReturn(new PageResult<>(List.of(PartyContactResponse.builder().referenceId("REF1").build()), 0, 10, 1L));
        call("/search", "{\"partyReferenceId\":\"PTY1\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));
    }
}
