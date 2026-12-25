package com.ecommerce.platform.identity.constants;

public final class SecurityConstants {
    public static final String AUTH_HEADER = "Authorization";
    public static final String BEARER_PREFIX = "Bearer ";
    public static final String CLAIM_USER_REF_ID = "userReferenceId";
    public static final String CLAIM_ROLES = "roles";
    public static final String CLAIM_PERMISSIONS = "permissions";

    // Rate limiting & lockout defaults
    public static final int MAX_FAILED_LOGIN_ATTEMPTS = 5;
    public static final long ACCOUNT_LOCK_DURATION_MINUTES = 15;
    public static final int PASSWORD_HISTORY_RETENTION_COUNT = 5;

    private SecurityConstants() {}
}
