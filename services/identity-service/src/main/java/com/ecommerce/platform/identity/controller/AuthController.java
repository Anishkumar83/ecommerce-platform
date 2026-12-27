package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.identity.service.SignUpService;
import com.ecommerce.platform.identity.service.AttemptLimiter.Limit;
import com.ecommerce.platform.identity.service.AttemptLimiter;
import com.ecommerce.platform.identity.security.ClientAddress;
import com.ecommerce.platform.identity.dto.request.ConfirmSignUpRequest;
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
    private SignUpService signUpService;
    private AttemptLimiter attemptLimiter;
    private ClientAddress clientAddress;

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        log.info("REST /login called for identifier: {}", request.getUsername());
        String ipAddress = clientAddress.of(httpRequest);
        attemptLimiter.check(Limit.LOGIN_BY_ADDRESS, ipAddress);
        String userAgent = httpRequest.getHeader("User-Agent");
        LoginResponse response = authenticationService.login(request, ipAddress, userAgent);
        return ApiResponse.success(response, "Login successful");
    }

    /** First step to a customer account: sends a code to the email address. */
    @PostMapping("/register")
    public ApiResponse<Void> register(@Valid @RequestBody RegisterCustomerRequest request, HttpServletRequest httpRequest) {
        attemptLimiter.check(Limit.SIGN_UP_BY_ADDRESS, clientAddress.of(httpRequest));
        attemptLimiter.check(Limit.SIGN_UP_BY_EMAIL, request.getEmail().trim().toLowerCase());
        signUpService.start(request);
        return ApiResponse.success(null, "Check your email for a code");
    }

    /** Second step: with the right code, the account is created and signed in. */
    @PostMapping("/register/confirm")
    public ApiResponse<LoginResponse> confirmRegistration(@Valid @RequestBody ConfirmSignUpRequest request, HttpServletRequest httpRequest) {
        String address = clientAddress.of(httpRequest);
        attemptLimiter.check(Limit.CODE_BY_ADDRESS, address);
        String email = signUpService.confirm(request.email(), request.code());
        return ApiResponse.success(authenticationService.signInConfirmed(email, request.deviceId(), address, httpRequest.getHeader("User-Agent")), "Account created");
    }

    @PostMapping("/refresh-token")
    public ApiResponse<LoginResponse> refreshToken(@Valid @RequestBody RefreshTokenRequest request, HttpServletRequest httpRequest) {
        log.info("REST /refresh-token called for device: {}", request.getDeviceId());
        String ipAddress = clientAddress.of(httpRequest);
        String userAgent = httpRequest.getHeader("User-Agent");
        LoginResponse response = authenticationService.refreshToken(request, ipAddress, userAgent);
        return ApiResponse.success(response, "Token refreshed successfully");
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@Valid @RequestBody LogoutRequest request, HttpServletRequest httpRequest) {
        log.info("REST /logout called: allSessions={}", request.isAllSessions());
        String ipAddress = clientAddress.of(httpRequest);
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
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request, HttpServletRequest httpRequest) {
        log.info("REST /forgot-password called for identifier: {}", request.getUsernameOrEmail());
        attemptLimiter.check(Limit.RESET_BY_ADDRESS, clientAddress.of(httpRequest));
        attemptLimiter.check(Limit.RESET_BY_ACCOUNT, request.getUsernameOrEmail().trim().toLowerCase());
        authenticationService.forgotPassword(request);
        return ApiResponse.success(null, "If the account exists, a link to choose a new password is on its way");
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request, HttpServletRequest httpRequest) {
        log.info("REST /reset-password called");
        attemptLimiter.check(Limit.CODE_BY_ADDRESS, clientAddress.of(httpRequest));
        authenticationService.resetPassword(request);
        return ApiResponse.success(null, "Password has been successfully reset");
    }
}
