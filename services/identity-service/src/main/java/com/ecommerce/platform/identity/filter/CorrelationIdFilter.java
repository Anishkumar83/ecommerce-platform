package com.ecommerce.platform.identity.filter;

import com.ecommerce.platform.data.observability.DataAccessExecutionContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.NoArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@NoArgsConstructor
public class CorrelationIdFilter extends OncePerRequestFilter {

    public static final String CORRELATION_ID_HEADER = "X-Correlation-Id";
    public static final String EXECUTION_ID_HEADER = "X-Execution-Id";
    public static final String MDC_CORRELATION_ID = "correlationId";
    public static final String MDC_EXECUTION_ID = "executionId";

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String correlationId = request.getHeader(CORRELATION_ID_HEADER);
        if (!StringUtils.hasText(correlationId)) {
            correlationId = UUID.randomUUID().toString();
        }

        String executionId = UUID.randomUUID().toString();

        MDC.put(MDC_CORRELATION_ID, correlationId);
        MDC.put(MDC_EXECUTION_ID, executionId);
        DataAccessExecutionContext.setCorrelationId(correlationId);

        response.setHeader(CORRELATION_ID_HEADER, correlationId);
        response.setHeader(EXECUTION_ID_HEADER, executionId);

        long startTime = System.currentTimeMillis();
        log.debug("HTTP {} {} incoming [remote={}]", request.getMethod(), request.getRequestURI(), request.getRemoteAddr());

        try {
            filterChain.doFilter(request, response);
        } finally {
            long duration = System.currentTimeMillis() - startTime;
            log.debug("HTTP {} {} completed with status {} in {} ms", request.getMethod(), request.getRequestURI(), response.getStatus(), duration);
            MDC.remove(MDC_CORRELATION_ID);
            MDC.remove(MDC_EXECUTION_ID);
            DataAccessExecutionContext.clear();
        }
    }
}
