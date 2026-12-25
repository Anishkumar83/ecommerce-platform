package com.ecommerce.platform.identity.exception;

import com.ecommerce.platform.identity.dto.response.ApiResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("GlobalExceptionHandler Tests")
class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    @DisplayName("Should handle ResourceNotFoundException with 404")
    void testHandleResourceNotFound() {
        ResourceNotFoundException ex = new ResourceNotFoundException("User", "referenceId", "USR999");
        ResponseEntity<ApiResponse<Void>> response = handler.handleResourceNotFound(ex);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertNotNull(response.getBody());
        assertFalse(response.getBody().isSuccess());
        assertEquals("RESOURCE_NOT_FOUND", response.getBody().getCode());
    }

    @Test
    @DisplayName("Should handle AuthenticationFailedException with 401")
    void testHandleAuthenticationFailed() {
        AuthenticationFailedException ex = new AuthenticationFailedException("Invalid credentials");
        ResponseEntity<ApiResponse<Void>> response = handler.handleAuthenticationFailed(ex);

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("AUTHENTICATION_FAILED", response.getBody().getCode());
    }

    @Test
    @DisplayName("Should handle AccountLockedException with 423 LOCKED")
    void testHandleAccountLocked() {
        AccountLockedException ex = new AccountLockedException("Account locked");
        ResponseEntity<ApiResponse<Void>> response = handler.handleAccountLocked(ex);

        assertEquals(HttpStatus.LOCKED, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("ACCOUNT_LOCKED", response.getBody().getCode());
    }

    @Test
    @DisplayName("Should handle OptimisticLockException with 409 CONFLICT")
    void testHandleOptimisticLock() {
        OptimisticLockException ex = new OptimisticLockException("Concurrent modification");
        ResponseEntity<ApiResponse<Void>> response = handler.handleOptimisticLock(ex);

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("CONCURRENT_MODIFICATION", response.getBody().getCode());
    }
}
