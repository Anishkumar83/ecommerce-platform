package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.domain.IamUser;

public interface PasswordService {
    void validatePasswordPolicy(String rawPassword);
    String hashPassword(String rawPassword);
    boolean matches(String rawPassword, String encodedPassword);
    void checkPasswordHistory(Long userId, String rawPassword);
    void recordPasswordHistory(Long userId, String encodedPassword);
    String generatePasswordResetToken(IamUser user);
    /** Returns the id of the user. */
    Long resetPassword(String rawResetToken, String newPassword);
}
