package com.ecommerce.platform.web.security;

import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

import java.util.Collection;
import java.util.List;
import java.util.Set;

/**
 * Who is making the current request, taken from their verified token. Each service's
 * JwtAuthenticationFilter stores one on the request under {@link #ATTRIBUTE}.
 *
 * @param userReferenceId null for service tokens
 */
public record Caller(String subject, String userReferenceId, Set<String> roles, Set<String> permissions) {

    public static final String ATTRIBUTE = Caller.class.getName();
    private static final String ADMIN_ROLE = "PLATFORM_ADMIN";

    /** Builds a caller from raw token claims. A missing or malformed list grants nothing. */
    public static Caller of(String subject, Object userReferenceId, Object roles, Object permissions) {
        return new Caller(subject, userReferenceId instanceof String ref ? ref : null, toSet(roles), toSet(permissions));
    }

    /** The caller of the current request. Refuses instead of guessing when there is none. */
    public static Caller current() {
        RequestAttributes request = RequestContextHolder.getRequestAttributes();
        Object caller = request == null ? null : request.getAttribute(ATTRIBUTE, RequestAttributes.SCOPE_REQUEST);
        if (caller instanceof Caller found) {
            return found;
        }
        throw new AccessDeniedException("The request has no authenticated caller.");
    }

    /** Whom to write into a history. Work without a request, such as a scheduled job, goes by the fallback. */
    public static String subjectOr(String fallback) {
        RequestAttributes request = RequestContextHolder.getRequestAttributes();
        Object caller = request == null ? null : request.getAttribute(ATTRIBUTE, RequestAttributes.SCOPE_REQUEST);
        return caller instanceof Caller found ? found.subject() : fallback;
    }

    /** Platform administrators, and the services themselves, hold every permission. */
    public boolean has(String permission) {
        return roles.contains(ADMIN_ROLE) || permissions.contains(permission);
    }

    private static Set<String> toSet(Object claim) {
        return claim instanceof Collection<?> values
                ? Set.copyOf(values.stream().filter(String.class::isInstance).map(String.class::cast).toList())
                : Set.copyOf(List.of());
    }
}
