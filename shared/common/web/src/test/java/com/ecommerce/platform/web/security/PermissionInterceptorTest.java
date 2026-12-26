package com.ecommerce.platform.web.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.method.HandlerMethod;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PermissionInterceptorTest {

    static class Endpoints {
        @RequiresPermission({"THING_READ", "THING_ALL"}) public void guarded() { }
        @PublicEndpoint public void open() { }
        public void forgotten() { }
    }

    @AfterEach
    void clear() {
        RequestContextHolder.resetRequestAttributes();
    }

    private boolean call(String endpoint, Caller caller) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        if (caller != null) request.setAttribute(Caller.ATTRIBUTE, caller);
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));
        HandlerMethod handler = new HandlerMethod(new Endpoints(), Endpoints.class.getMethod(endpoint));
        return new PermissionInterceptor().preHandle(request, new MockHttpServletResponse(), handler);
    }

    private static Caller caller(List<String> roles, List<String> permissions) {
        return Caller.of("someone", "USR1", roles, permissions);
    }

    @Test
    void everyListedPermissionIsNeeded() throws Exception {
        assertTrue(call("guarded", caller(List.of(), List.of("THING_READ", "THING_ALL"))));
        assertThrows(AccessDeniedException.class, () -> call("guarded", caller(List.of(), List.of("THING_READ"))));
    }

    @Test
    void administratorsPassButStillNotOnUndeclaredEndpoints() throws Exception {
        assertTrue(call("guarded", caller(List.of("PLATFORM_ADMIN"), List.of())));
        assertThrows(AccessDeniedException.class, () -> call("forgotten", caller(List.of("PLATFORM_ADMIN"), List.of())));
    }

    @Test
    void publicEndpointsNeedNoCaller() throws Exception {
        assertTrue(call("open", null));
    }

    @Test
    void missingCallerOrMalformedClaimsGrantNothing() {
        assertThrows(AccessDeniedException.class, () -> call("guarded", null));
        assertThrows(AccessDeniedException.class, () -> call("guarded", Caller.of("x", null, "PLATFORM_ADMIN", null)));
    }
}
