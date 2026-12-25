package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.identity.dto.request.CreateUserRequest;
import com.ecommerce.platform.identity.dto.response.UserResponse;
import com.ecommerce.platform.identity.exception.GlobalExceptionHandler;
import com.ecommerce.platform.identity.service.UserService;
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
@DisplayName("UserController Tests")
class UserControllerTest {

    @Mock
    private UserService userService;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        UserController controller = new UserController();
        controller.setUserService(userService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        objectMapper = new ObjectMapper();
    }

    @Test
    @DisplayName("POST /api/v1/users/create should return 200 with UserResponse")
    void testCreateUser() throws Exception {
        CreateUserRequest request = CreateUserRequest.builder()
                .username("testuser")
                .email("test@platform.com")
                .password("Password123!")
                .build();

        UserResponse response = UserResponse.builder()
                .referenceId("USR123")
                .username("testuser")
                .email("test@platform.com")
                .statusCode("ACTIVE")
                .build();

        when(userService.createUser(any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/users/create")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.referenceId").value("USR123"))
                .andExpect(jsonPath("$.data.username").value("testuser"));
    }

    @Test
    @DisplayName("GET /api/v1/users/create should be rejected with 405 (POST-only architecture)")
    void testGetRejected() throws Exception {
        mockMvc.perform(get("/api/v1/users/create"))
                .andExpect(status().isMethodNotAllowed());
    }
}
