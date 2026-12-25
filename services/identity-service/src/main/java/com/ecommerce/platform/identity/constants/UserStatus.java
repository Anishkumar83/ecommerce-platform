package com.ecommerce.platform.identity.constants;

public enum UserStatus {
    NEW,
    ACTIVE,
    LOCKED,
    SUSPENDED,
    DISABLED,
    DELETED;

    public boolean canAuthenticate() {
        return this == ACTIVE;
    }
}
