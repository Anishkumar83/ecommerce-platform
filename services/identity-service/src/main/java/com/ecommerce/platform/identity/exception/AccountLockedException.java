package com.ecommerce.platform.identity.exception;

public class AccountLockedException extends IdentityException {
    public AccountLockedException(String message) {
        super("ACCOUNT_LOCKED", message);
    }
}
