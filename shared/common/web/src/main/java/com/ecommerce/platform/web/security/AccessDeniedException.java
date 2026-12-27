package com.ecommerce.platform.web.security;

/** The caller is known but may not do this. Reported as 403. */
public class AccessDeniedException extends RuntimeException {

    public AccessDeniedException(String message) {
        super(message);
    }
}
