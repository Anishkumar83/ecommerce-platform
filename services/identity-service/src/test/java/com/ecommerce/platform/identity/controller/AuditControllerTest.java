package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.AuditSearchRequest;
import com.ecommerce.platform.identity.dto.response.AuditLogResponse;
import com.ecommerce.platform.identity.exception.GlobalExceptionHandler;
import com.ecommerce.platform.identity.service.AuditService;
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
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
@DisplayName("AuditController Tests")
class AuditControllerTest {

    @Mock
    private AuditService auditService;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        AuditController controller = new AuditController();
        controller.setAuditService(auditService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        objectMapper = new ObjectMapper();
    }

    @Test
    @DisplayName("POST /api/v1/audit/search should return 200 with PageDto<AuditLogResponse>")
    void testSearchAudit() throws Exception {
        AuditSearchRequest request = AuditSearchRequest.builder()
                .userReferenceId("USR001")
                .eventCode("LOGIN_SUCCESS")
                .page(0)
                .size(10)
                .build();

        AuditLogResponse auditLog = AuditLogResponse.builder()
                .referenceId("AUDIT001")
                .userReferenceId("USR001")
                .eventCode("LOGIN_SUCCESS")
                .resultCode("SUCCESS")
                .ipAddress("127.0.0.1")
                .userAgent("TestBrowser")
                .correlationId("corr-123")
                .createdAt(Instant.now())
                .build();

        PageResult<AuditLogResponse> pageResult = new PageResult<>(List.of(auditLog), 0, 10, 1);
        when(auditService.searchAudit(any())).thenReturn(pageResult);

        mockMvc.perform(post("/api/v1/audit/search")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.items[0].referenceId").value("AUDIT001"));
    }

    @Test
    @DisplayName("GET /api/v1/audit/search should be rejected with 405 (POST-only architecture)")
    void testGetRejected() throws Exception {
        mockMvc.perform(get("/api/v1/audit/search"))
                .andExpect(status().isMethodNotAllowed());
    }
}
