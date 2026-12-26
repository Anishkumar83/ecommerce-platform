package com.ecommerce.platform.product.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.Getter;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;

/**
 * Validates platform JWTs with the shared HS256 key from jwt.secret (JWT_SECRET env var). The embedded
 * default only applies outside a Spring context and must match identity-service's jwt.secret.
 */
@Slf4j
@Getter
@Setter
@Component
public class JwtValidator {

    @Value("${jwt.secret:c2VjdXJlX2lkZW50aXR5X3NlcnZpY2Vfc2VjcmV0X2tleV9mb3Jfand0X3NpZ25pbmdfMjAyNg==}")
    private String secret;

    private SecretKey key() {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public boolean isValid(String token) {
        try {
            Jwts.parser().verifyWith(key()).build().parseSignedClaims(token);
            return true;
        } catch (ExpiredJwtException ex) {
            log.warn("Rejected expired token: {}", ex.getMessage());
        } catch (JwtException | IllegalArgumentException ex) {
            log.warn("Rejected invalid token: {}", ex.getMessage());
        }
        return false;
    }

    public Claims parse(String token) {
        return Jwts.parser().verifyWith(key()).build().parseSignedClaims(token).getPayload();
    }
}
