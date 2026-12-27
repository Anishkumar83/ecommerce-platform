package com.ecommerce.platform.identity.security;

import jakarta.servlet.http.HttpServletRequest;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Set;

/** Where a request comes from. Anybody can send an X-Forwarded-For header, so it only counts when it was added by a proxy of ours. */
@Setter
@NoArgsConstructor
public class ClientAddress {

    private Set<String> trustedProxies = Set.of();

    public String of(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded == null || forwarded.isBlank() || !trustedProxies.contains(request.getRemoteAddr())) {
            return request.getRemoteAddr();
        }
        // A proxy appends the address it saw. Everything before that came from the caller.
        return forwarded.substring(forwarded.lastIndexOf(',') + 1).trim();
    }
}
