package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.identity.dto.request.CreateRoleRequest;
import com.ecommerce.platform.identity.dto.response.RoleResponse;
import com.ecommerce.platform.identity.exception.GlobalExceptionHandler;
import com.ecommerce.platform.identity.service.RoleService;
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
@DisplayName("RoleController Tests")
class RoleControllerTest {

    @Mock
    private RoleService roleService;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        RoleController controller = new RoleController();
        controller.setRoleService(roleService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        objectMapper = new ObjectMapper();
    }

    @Test
    @DisplayName("POST /api/v1/roles/create should return 200 with RoleResponse")
    void testCreateRole() throws Exception {
        CreateRoleRequest request = CreateRoleRequest.builder()
                .roleCode("TEST_ROLE")
                .roleName("Test Role")
                .description("Role for testing")
                .build();

        RoleResponse response = RoleResponse.builder()
                .referenceId("ROL123")
                .roleCode("TEST_ROLE")
                .roleName("Test Role")
                .statusCode("ACTIVE")
                .build();

        when(roleService.createRole(any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/roles/create")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.referenceId").value("ROL123"))
                .andExpect(jsonPath("$.data.roleCode").value("TEST_ROLE"));
    }

    @Test
    @DisplayName("GET /api/v1/roles/create should be rejected with 405 (POST-only architecture)")
    void testGetRejected() throws Exception {
        mockMvc.perform(get("/api/v1/roles/create"))
                .andExpect(status().isMethodNotAllowed());
    }
}
