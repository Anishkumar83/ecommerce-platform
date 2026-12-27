package com.ecommerce.platform.identity.service;

import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamPasswordHistory;
import com.ecommerce.platform.identity.domain.IamPasswordReset;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.exception.InvalidTokenException;
import com.ecommerce.platform.identity.exception.PasswordPolicyException;
import com.ecommerce.platform.identity.repository.PasswordHistoryRepository;
import com.ecommerce.platform.identity.repository.PasswordResetRepository;
import com.ecommerce.platform.identity.repository.UserRepository;
import com.ecommerce.platform.identity.util.ReferenceIdGenerator;
import com.ecommerce.platform.identity.util.TokenHashUtil;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

@Slf4j
@Setter
@NoArgsConstructor
public class PasswordServiceImpl implements PasswordService {

    private PasswordEncoder passwordEncoder;
    private UserRepository userRepository;
    private PasswordHistoryRepository passwordHistoryRepository;
    private PasswordResetRepository passwordResetRepository;
    private AuditService auditService;

    private static final int MIN_LENGTH = 8;
    private static final int MAX_LENGTH = 128;
    private static final Pattern UPPERCASE_PATTERN = Pattern.compile("[A-Z]");
    private static final Pattern LOWERCASE_PATTERN = Pattern.compile("[a-z]");
    private static final Pattern DIGIT_PATTERN = Pattern.compile("[0-9]");
    private static final Pattern SPECIAL_CHAR_PATTERN = Pattern.compile("[!@#$%^&*(),.?\":{}|<>]");
    private static final int HISTORY_LIMIT = 5;
    private static final long RESET_TOKEN_VALIDITY_SECONDS = 900; // 15 minutes

    @Override
    public void validatePasswordPolicy(String rawPassword) {
        if (rawPassword == null || rawPassword.length() < MIN_LENGTH || rawPassword.length() > MAX_LENGTH) {
            throw new PasswordPolicyException("Password must be between " + MIN_LENGTH + " and " + MAX_LENGTH + " characters");
        }
        if (!UPPERCASE_PATTERN.matcher(rawPassword).find()) {
            throw new PasswordPolicyException("Password must contain at least one uppercase letter");
        }
        if (!LOWERCASE_PATTERN.matcher(rawPassword).find()) {
            throw new PasswordPolicyException("Password must contain at least one lowercase letter");
        }
        if (!DIGIT_PATTERN.matcher(rawPassword).find()) {
            throw new PasswordPolicyException("Password must contain at least one digit");
        }
        if (!SPECIAL_CHAR_PATTERN.matcher(rawPassword).find()) {
            throw new PasswordPolicyException("Password must contain at least one special character");
        }
    }

    @Override
    public String hashPassword(String rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }

    @Override
    public boolean matches(String rawPassword, String encodedPassword) {
        return passwordEncoder.matches(rawPassword, encodedPassword);
    }

    @Override
    @Transactional(readOnly = true)
    public void checkPasswordHistory(Long userId, String rawPassword) {
        log.debug("Checking password history against last {} entries for userId={}", HISTORY_LIMIT, userId);
        List<IamPasswordHistory> history = passwordHistoryRepository.findRecentByUserId(userId, HISTORY_LIMIT);
        for (IamPasswordHistory entry : history) {
            if (passwordEncoder.matches(rawPassword, entry.getPasswordHash())) {
                log.warn("Password rejected: matches recent password history for userId={}", userId);
                throw new PasswordPolicyException("Password has been used recently. Choose a different password.");
            }
        }
    }

    @Override
    @Transactional
    public void recordPasswordHistory(Long userId, String encodedPassword) {
        IamPasswordHistory history = IamPasswordHistory.builder()
                .userId(userId)
                .passwordHash(encodedPassword)
                .createdAt(Instant.now())
                .build();
        passwordHistoryRepository.save(history);
        log.debug("Recorded new password history entry for userId={}", userId);
    }

    @Override
    @Transactional
    public String generatePasswordResetToken(IamUser user) {
        String rawToken = UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        String tokenHash = TokenHashUtil.hash(rawToken);

        // Invalidate prior unused tokens
        passwordResetRepository.invalidateUserTokens(user.getId());

        IamPasswordReset reset = IamPasswordReset.builder()
                .referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PASSWORD_RESET))
                .userId(user.getId())
                .tokenHash(tokenHash)
                .expiresAt(Instant.now().plusSeconds(RESET_TOKEN_VALIDITY_SECONDS))
                .used(false)
                .createdAt(Instant.now())
                .build();

        passwordResetRepository.save(reset);
        log.info("Generated password reset token for userId={}, resetRefId={}", user.getId(), reset.getReferenceId());

        if (auditService != null) {
            auditService.logAuthEvent(user.getId(), user.getReferenceId(), "PASSWORD_RESET_REQUESTED", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Password reset token generated");
        }

        return rawToken;
    }

    @Override
    @Transactional
    public Long resetPassword(String rawResetToken, String newPassword) {
        validatePasswordPolicy(newPassword);

        String tokenHash = TokenHashUtil.hash(rawResetToken);
        IamPasswordReset reset = passwordResetRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new InvalidTokenException("Invalid or expired password reset token"));

        if (reset.isUsed()) {
            log.warn("Password reset rejected: token already used for resetRefId={}", reset.getReferenceId());
            throw new InvalidTokenException("Password reset token has already been used");
        }

        if (reset.getExpiresAt().isBefore(Instant.now())) {
            log.warn("Password reset rejected: token expired for resetRefId={}", reset.getReferenceId());
            throw new InvalidTokenException("Password reset token has expired");
        }

        IamUser user = userRepository.findById(reset.getUserId())
                .orElseThrow(() -> new InvalidTokenException("User associated with reset token not found"));

        checkPasswordHistory(user.getId(), newPassword);

        String encodedPassword = hashPassword(newPassword);
        userRepository.updatePassword(user.getId(), encodedPassword);
        recordPasswordHistory(user.getId(), encodedPassword);
        passwordResetRepository.markAsUsed(tokenHash);
        log.info("Successfully reset password for userId={}", user.getId());

        if (auditService != null) {
            auditService.logAuthEvent(user.getId(), user.getReferenceId(), "PASSWORD_RESET_COMPLETED", "SUCCESS",
                    "SYSTEM", "SYSTEM", "Password successfully reset via token");
        }
        return user.getId();
    }
}
