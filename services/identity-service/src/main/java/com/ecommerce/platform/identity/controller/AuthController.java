package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.identity.dto.request.ForgotPasswordRequest;
import com.ecommerce.platform.identity.dto.request.LoginRequest;
import com.ecommerce.platform.identity.dto.request.LogoutRequest;
import com.ecommerce.platform.identity.dto.request.RefreshTokenRequest;
import com.ecommerce.platform.identity.dto.request.ResetPasswordRequest;
import com.ecommerce.platform.identity.dto.request.ValidateTokenRequest;
import com.ecommerce.platform.web.dto.response.ApiResponse;
import com.ecommerce.platform.identity.dto.response.LoginResponse;
import com.ecommerce.platform.identity.dto.response.TokenValidationResponse;
import com.ecommerce.platform.identity.dto.request.RegisterCustomerRequest;
import com.ecommerce.platform.identity.service.AuthenticationService;
import com.ecommerce.platform.identity.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/v1/auth")
@Setter
@NoArgsConstructor
public class AuthController {

    private AuthenticationService authenticationService;
    private UserService userService;

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        log.info("REST /login called for identifier: {}", request.getUsername());
        String ipAddress = getClientIp(httpRequest);
        String userAgent = httpRequest.getHeader("User-Agent");
        LoginResponse response = authenticationService.login(request, ipAddress, userAgent);
        return ApiResponse.success(response, "Login successful");
    }

    /** Creates a customer account and signs it in. */
    @PostMapping("/register")
    public ApiResponse<LoginResponse> register(@Valid @RequestBody RegisterCustomerRequest request, HttpServletRequest httpRequest) {
        userService.registerCustomer(request);
        LoginRequest login = new LoginRequest();
        login.setUsername(request.getEmail());
        login.setPassword(request.getPassword());
        login.setDeviceId(request.getDeviceId());
        return ApiResponse.success(authenticationService.login(login, getClientIp(httpRequest), httpRequest.getHeader("User-Agent")), "Account created");
    }

    @PostMapping("/refresh-token")
    public ApiResponse<LoginResponse> refreshToken(@Valid @RequestBody RefreshTokenRequest request, HttpServletRequest httpRequest) {
        log.info("REST /refresh-token called for device: {}", request.getDeviceId());
        String ipAddress = getClientIp(httpRequest);
        String userAgent = httpRequest.getHeader("User-Agent");
        LoginResponse response = authenticationService.refreshToken(request, ipAddress, userAgent);
        return ApiResponse.success(response, "Token refreshed successfully");
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@Valid @RequestBody LogoutRequest request, HttpServletRequest httpRequest) {
        log.info("REST /logout called: allSessions={}", request.isAllSessions());
        String ipAddress = getClientIp(httpRequest);
        String userAgent = httpRequest.getHeader("User-Agent");
        authenticationService.logout(request, ipAddress, userAgent);
        return ApiResponse.success(null, "Logout successful");
    }

    @PostMapping("/validate-token")
    public ApiResponse<TokenValidationResponse> validateToken(@Valid @RequestBody ValidateTokenRequest request) {
        log.debug("REST /validate-token called");
        TokenValidationResponse response = authenticationService.validateToken(request);
        return ApiResponse.success(response, "Token validated");
    }

    @PostMapping("/forgot-password")
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        log.info("REST /forgot-password called for identifier: {}", request.getUsernameOrEmail());
        authenticationService.forgotPassword(request);
        return ApiResponse.success(null, "If the account exists, password reset instructions have been generated");
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        log.info("REST /reset-password called");
        authenticationService.resetPassword(request);
        return ApiResponse.success(null, "Password has been successfully reset");
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isBlank()) {
            return xForwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
