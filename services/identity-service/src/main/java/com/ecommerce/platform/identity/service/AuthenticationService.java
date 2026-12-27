package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.dto.request.ForgotPasswordRequest;
import com.ecommerce.platform.identity.dto.request.LoginRequest;
import com.ecommerce.platform.identity.dto.request.LogoutRequest;
import com.ecommerce.platform.identity.dto.request.RefreshTokenRequest;
import com.ecommerce.platform.identity.dto.request.ResetPasswordRequest;
import com.ecommerce.platform.identity.dto.request.ValidateTokenRequest;
import com.ecommerce.platform.identity.dto.response.LoginResponse;
import com.ecommerce.platform.identity.dto.response.TokenValidationResponse;

public interface AuthenticationService {
    LoginResponse login(LoginRequest request, String ipAddress, String userAgent);
    /** For somebody who has just proven to own this account in another way than with a password. */
    LoginResponse signInConfirmed(String email, String deviceId, String ipAddress, String userAgent);
    LoginResponse refreshToken(RefreshTokenRequest request, String ipAddress, String userAgent);
    void logout(LogoutRequest request, String ipAddress, String userAgent);
    TokenValidationResponse validateToken(ValidateTokenRequest request);
    void forgotPassword(ForgotPasswordRequest request);
    void resetPassword(ResetPasswordRequest request);
}
