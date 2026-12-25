package com.ecommerce.platform.identity.exception;

public class PasswordPolicyException extends IdentityException {
    public PasswordPolicyException(String message) {
        super("PASSWORD_POLICY_VIOLATION", message);
    }
}
