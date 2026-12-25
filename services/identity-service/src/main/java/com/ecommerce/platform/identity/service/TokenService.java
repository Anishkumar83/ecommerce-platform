package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.domain.IamRefreshToken;

public interface TokenService {
    String createRefreshToken(Long userId, String deviceInfo, String ipAddress);
    IamRefreshToken validateAndRotateRefreshToken(String rawRefreshToken, String deviceInfo, String ipAddress, String newRawRefreshToken);
    void revokeRefreshToken(String rawRefreshToken);
    void revokeAllUserTokens(Long userId);
}
