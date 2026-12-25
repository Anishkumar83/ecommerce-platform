package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.identity.dto.request.CreatePermissionRequest;
import com.ecommerce.platform.identity.dto.request.PermissionDetailRequest;
import com.ecommerce.platform.identity.dto.response.PermissionResponse;
import com.ecommerce.platform.identity.exception.GlobalExceptionHandler;
import com.ecommerce.platform.identity.service.PermissionService;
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

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
@DisplayName("PermissionController Tests")
class PermissionControllerTest {

    @Mock
    private PermissionService permissionService;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        PermissionController controller = new PermissionController();
        controller.setPermissionService(permissionService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        objectMapper = new ObjectMapper();
    }

    @Test
    @DisplayName("POST /api/v1/permissions/create should return 200 with PermissionResponse")
    void testCreatePermission() throws Exception {
        CreatePermissionRequest request = CreatePermissionRequest.builder()
                .permissionCode("USER_READ")
                .permissionName("Read User")
                .resourceCode("USER")
                .operationCode("READ")
                .build();

        PermissionResponse response = PermissionResponse.builder()
                .referenceId("PRM123")
                .permissionCode("USER_READ")
                .permissionName("Read User")
                .resourceCode("USER")
                .operationCode("READ")
                .statusCode("ACTIVE")
                .build();

        when(permissionService.createPermission(any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/permissions/create")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.referenceId").value("PRM123"))
                .andExpect(jsonPath("$.data.permissionCode").value("USER_READ"));
    }

    @Test
    @DisplayName("POST /api/v1/permissions/detail should return 200 with PermissionResponse")
    void testGetPermissionDetail() throws Exception {
        PermissionDetailRequest request = PermissionDetailRequest.builder()
                .permissionCode("USER_READ")
                .build();

        PermissionResponse response = PermissionResponse.builder()
                .referenceId("PRM123")
                .permissionCode("USER_READ")
                .permissionName("Read User")
                .statusCode("ACTIVE")
                .build();

        when(permissionService.getPermissionDetail(any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/permissions/detail")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.referenceId").value("PRM123"));
    }

    @Test
    @DisplayName("GET /api/v1/permissions/create should be rejected with 405 (POST-only architecture)")
    void testGetRejected() throws Exception {
        mockMvc.perform(get("/api/v1/permissions/create"))
                .andExpect(status().isMethodNotAllowed());
    }
}
