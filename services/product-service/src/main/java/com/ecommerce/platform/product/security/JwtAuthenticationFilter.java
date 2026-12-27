package com.ecommerce.platform.product.security;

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
 * Requires a valid platform JWT on every request except actuator probes and the public shop, and records the
 * {@link Caller}, whose permissions PermissionInterceptor checks on every endpoint.
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtValidator jwtValidator;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getRequestURI().startsWith("/actuator/") || request.getRequestURI().startsWith("/api/v1/shop/");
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
