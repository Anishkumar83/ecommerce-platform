package com.ecommerce.platform.identity.exception;

public class ResourceAlreadyExistsException extends IdentityException {
    public ResourceAlreadyExistsException(String message) {
        super("RESOURCE_ALREADY_EXISTS", message);
    }

    public ResourceAlreadyExistsException(String resourceName, String fieldName, Object fieldValue) {
        super("RESOURCE_ALREADY_EXISTS", String.format("%s already exists with %s: '%s'", resourceName, fieldName, fieldValue));
    }
}
