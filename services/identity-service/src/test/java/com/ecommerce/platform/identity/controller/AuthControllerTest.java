package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.identity.security.ClientAddress;
import com.ecommerce.platform.identity.service.AttemptLimiter;
import com.ecommerce.platform.identity.dto.request.ForgotPasswordRequest;
import com.ecommerce.platform.identity.dto.request.LoginRequest;
import com.ecommerce.platform.identity.dto.response.LoginResponse;
import com.ecommerce.platform.identity.dto.response.UserResponse;
import com.ecommerce.platform.identity.exception.GlobalExceptionHandler;
import com.ecommerce.platform.identity.service.AuthenticationService;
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

import static org.mockito.Mockito.mock;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
@DisplayName("AuthController Tests")
class AuthControllerTest {

    @Mock
    private AuthenticationService authenticationService;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        AuthController controller = new AuthController();
        controller.setAuthenticationService(authenticationService);
        controller.setAttemptLimiter(mock(AttemptLimiter.class));
        controller.setClientAddress(new ClientAddress());
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        objectMapper = new ObjectMapper();
    }

    @Test
    @DisplayName("POST /api/v1/auth/login should return 200 with LoginResponse envelope")
    void testLoginSuccess() throws Exception {
        LoginRequest request = LoginRequest.builder()
                .username("admin")
                .password("Admin@123")
                .build();

        UserResponse user = UserResponse.builder().username("admin").build();
        LoginResponse response = LoginResponse.builder()
                .accessToken("mock.jwt.token")
                .refreshToken("mock-refresh-token")
                .tokenType("Bearer")
                .expiresIn(900)
                .user(user)
                .build();

        when(authenticationService.login(any(), any(), any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").value("mock.jwt.token"))
                .andExpect(jsonPath("$.data.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.data.user.username").value("admin"));
    }

    @Test
    @DisplayName("GET /api/v1/auth/login should be rejected with 405 Method Not Allowed (POST-only architecture)")
    void testGetLoginRejected() throws Exception {
        mockMvc.perform(get("/api/v1/auth/login"))
                .andExpect(status().isMethodNotAllowed());
    }

    @Test
    @DisplayName("POST /api/v1/auth/forgot-password should return 200 envelope")
    void testForgotPassword() throws Exception {
        ForgotPasswordRequest request = ForgotPasswordRequest.builder()
                .usernameOrEmail("admin@platform.com")
                .build();

        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }
}
