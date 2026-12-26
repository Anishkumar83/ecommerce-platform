package com.ecommerce.platform.web.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Enforces {@link RequiresPermission}. A platform endpoint with neither that nor {@link PublicEndpoint} is refused,
 * so a forgotten annotation shows up as a broken endpoint and not as an open one.
 */
public class PermissionInterceptor implements HandlerInterceptor {

    private static final String PLATFORM_PACKAGE = "com.ecommerce.platform.";

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!(handler instanceof HandlerMethod method) || !method.getBeanType().getName().startsWith(PLATFORM_PACKAGE)) {
            return true;
        }
        if (method.hasMethodAnnotation(PublicEndpoint.class)) {
            return true;
        }
        RequiresPermission required = method.getMethodAnnotation(RequiresPermission.class);
        if (required == null || required.value().length == 0) {
            throw new AccessDeniedException("This endpoint does not declare who may use it.");
        }
        Caller caller = Caller.current();
        for (String permission : required.value()) {
            if (!caller.has(permission)) {
                throw new AccessDeniedException("You need the " + permission + " permission to do this.");
            }
        }
        return true;
    }
}
