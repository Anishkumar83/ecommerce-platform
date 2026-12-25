package com.ecommerce.platform.identity.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.UUID;

@Slf4j
@Getter
@Setter
@NoArgsConstructor
public class JwtTokenProvider {

    private String secretKey = "c2VjdXJlX2lkZW50aXR5X3NlcnZpY2Vfc2VjcmV0X2tleV9mb3Jfand0X3NpZ25pbmdfMjAyNg==";
    private long accessTokenExpirationSeconds = 900; // 15 mins
    private long refreshTokenExpirationSeconds = 604800; // 7 days

    private SecretKey key;

    @PostConstruct
    public void init() {
        if (secretKey == null || secretKey.length() < 32) {
            throw new IllegalArgumentException("JWT secret key must be at least 32 characters long");
        }
        this.key = Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
    }

    public String generateAccessToken(String username, String userReferenceId, List<String> roles, List<String> permissions) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(accessTokenExpirationSeconds);

        return Jwts.builder()
                .subject(username)
                .claim("userReferenceId", userReferenceId)
                .claim("roles", roles)
                .claim("permissions", permissions)
                .id(UUID.randomUUID().toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(key)
                .compact();
    }

    public Claims parseAndValidateToken(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean validateToken(String token) {
        try {
            parseAndValidateToken(token);
            return true;
        } catch (ExpiredJwtException ex) {
            log.warn("JWT token is expired: {}", ex.getMessage());
        } catch (JwtException | IllegalArgumentException ex) {
            log.warn("Invalid JWT token: {}", ex.getMessage());
        }
        return false;
    }

    public String getUsernameFromToken(String token) {
        return parseAndValidateToken(token).getSubject();
    }

    public String getUserReferenceIdFromToken(String token) {
        return parseAndValidateToken(token).get("userReferenceId", String.class);
    }

    @SuppressWarnings("unchecked")
    public List<String> getRolesFromToken(String token) {
        return parseAndValidateToken(token).get("roles", List.class);
    }

    @SuppressWarnings("unchecked")
    public List<String> getPermissionsFromToken(String token) {
        return parseAndValidateToken(token).get("permissions", List.class);
    }

    public Instant getExpirationFromToken(String token) {
        Date expiration = parseAndValidateToken(token).getExpiration();
        return expiration != null ? expiration.toInstant() : null;
    }
}
