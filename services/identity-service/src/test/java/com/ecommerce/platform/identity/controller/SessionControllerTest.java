package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.RevokeSessionRequest;
import com.ecommerce.platform.identity.dto.request.SessionSearchRequest;
import com.ecommerce.platform.identity.dto.response.SessionResponse;
import com.ecommerce.platform.identity.exception.GlobalExceptionHandler;
import com.ecommerce.platform.identity.service.SessionService;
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

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
@DisplayName("SessionController Tests")
class SessionControllerTest {

    @Mock
    private SessionService sessionService;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        SessionController controller = new SessionController();
        controller.setSessionService(sessionService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        objectMapper = new ObjectMapper();
    }

    @Test
    @DisplayName("POST /api/v1/sessions/search should return 200 with PageDto<SessionResponse>")
    void testSearchSessions() throws Exception {
        SessionSearchRequest request = SessionSearchRequest.builder()
                .userReferenceId("USR001")
                .page(0)
                .size(10)
                .build();

        SessionResponse session = SessionResponse.builder()
                .sessionReferenceId("SES001")
                .userReferenceId("USR001")
                .ipAddress("127.0.0.1")
                .userAgent("TestBrowser")
                .active(true)
                .createdAt(Instant.now())
                .build();

        PageResult<SessionResponse> pageResult = new PageResult<>(List.of(session), 0, 10, 1);
        when(sessionService.searchSessions(any())).thenReturn(pageResult);

        mockMvc.perform(post("/api/v1/sessions/search")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.items[0].sessionReferenceId").value("SES001"));
    }

    @Test
    @DisplayName("POST /api/v1/sessions/revoke should return 200")
    void testRevokeSession() throws Exception {
        RevokeSessionRequest request = RevokeSessionRequest.builder()
                .sessionReferenceId("SES001")
                .build();

        mockMvc.perform(post("/api/v1/sessions/revoke")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        verify(sessionService).revokeSession("SES001");
    }

    @Test
    @DisplayName("GET /api/v1/sessions/search should be rejected with 405 (POST-only architecture)")
    void testGetRejected() throws Exception {
        mockMvc.perform(get("/api/v1/sessions/search"))
                .andExpect(status().isMethodNotAllowed());
    }
}
