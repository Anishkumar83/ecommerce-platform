package com.ecommerce.platform.workflow.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.UUID;

/**
 * Mints short-lived internal service tokens so this service can authenticate its own
 * outbound calls to other services (e.g. RestTaskExecutor calling party-service for a
 * SYSTEM_TASK). Tokens carry svc=true and a PLATFORM_ADMIN role so they satisfy the
 * same @PreAuthorize checks a human admin token would on identity-service, and pass
 * this service's own JwtAuthenticationFilter on party-service/workflow-service.
 * Secret must match JwtValidator.secret / identity-service's jwt.secret.
 */
@Getter
@Setter
@NoArgsConstructor
public class ServiceTokenIssuer {

    private String secret = "c2VjdXJlX2lkZW50aXR5X3NlcnZpY2Vfc2VjcmV0X2tleV9mb3Jfand0X3NpZ25pbmdfMjAyNg==";
    private String serviceName = "workflow-service";
    private long tokenTtlSeconds = 60;

    private SecretKey key() {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String issue() {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(serviceName)
                .claim("svc", true)
                .claim("roles", List.of("PLATFORM_ADMIN"))
                .claim("permissions", List.of())
                .id(UUID.randomUUID().toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(tokenTtlSeconds)))
                .signWith(key())
                .compact();
    }
}
