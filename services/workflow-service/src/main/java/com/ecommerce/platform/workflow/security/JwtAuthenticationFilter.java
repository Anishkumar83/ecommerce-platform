package com.ecommerce.platform.workflow.security;

import com.ecommerce.platform.web.security.Caller;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Requires a valid platform JWT (a user token forwarded by the frontend, or a service
 * token minted by ServiceTokenIssuer) on every request except actuator probes. Prior to
 * this filter, workflow-service accepted any request from anyone who could reach its
 * port -- see docs/adr/README.md ADR-0004 and docs/GAPS_AND_IMPROVEMENTS.md item A1.
 * This service does not do permission-based authorization of its own (only identity-
 * service does), so any signed, unexpired token is sufficient to pass this gate.
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtValidator jwtValidator;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getRequestURI().startsWith("/actuator/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String token = extractToken(request);
        if (!StringUtils.hasText(token) || !jwtValidator.isValid(token)) {
            log.warn("Rejecting unauthenticated request: {} {}", request.getMethod(), request.getRequestURI());
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write(
                    "{\"success\":false,\"code\":\"UNAUTHENTICATED\",\"message\":\"Missing or invalid bearer token\"}");
            return;
        }
        Claims claims = jwtValidator.parse(token);
        request.setAttribute(Caller.ATTRIBUTE,
                Caller.of(claims.getSubject(), claims.get("userReferenceId"), claims.get("roles"), claims.get("permissions")));
        filterChain.doFilter(request, response);
    }

    private String extractToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        return null;
    }
}
