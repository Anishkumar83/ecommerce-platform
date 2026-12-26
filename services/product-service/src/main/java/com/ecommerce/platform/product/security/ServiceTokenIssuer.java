package com.ecommerce.platform.product.security;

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
 * Mints short-lived tokens for calls this service makes on its own behalf, not for a signed-in user.
 * The secret must match the other services' jwt.secret.
 */
@Getter
@Setter
@NoArgsConstructor
public class ServiceTokenIssuer {

    private String secret;
    private String serviceName = "product-service";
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
