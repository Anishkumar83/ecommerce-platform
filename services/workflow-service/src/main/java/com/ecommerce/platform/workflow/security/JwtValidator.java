package com.ecommerce.platform.workflow.security;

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
 * Validates platform JWTs (user tokens issued by identity-service, or internal
 * service tokens issued by {@link ServiceTokenIssuer}) using the shared HS256
 * signing key, resolved from jwt.secret (application.yml, itself overridable via the
 * JWT_SECRET env var -- see docs/GAPS_AND_IMPROVEMENTS.md item A2). The embedded
 * default below only applies if that property is somehow unresolved (e.g. this class
 * instantiated outside a Spring context) and must match identity-service's jwt.secret.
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
