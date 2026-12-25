package com.ecommerce.platform.identity.constants;

public enum ActiveStatus {
    ACTV,
    INAC;

    public boolean isActive() {
        return this == ACTV;
    }
}
