package com.ecommerce.platform.identity.filter;

import com.ecommerce.platform.data.observability.DataAccessExecutionContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.slf4j.MDC;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("CorrelationIdFilter Tests")
class CorrelationIdFilterTest {

    @Mock
    private HttpServletRequest request;
    @Mock
    private HttpServletResponse response;
    @Mock
    private FilterChain filterChain;

    private final CorrelationIdFilter filter = new CorrelationIdFilter();

    @Test
    @DisplayName("Should extract existing Correlation-Id from header and bind to MDC and DataAccessExecutionContext")
    void testExistingCorrelationId() throws Exception {
        String existingCorrId = "corr-abc-123";
        when(request.getHeader(CorrelationIdFilter.CORRELATION_ID_HEADER)).thenReturn(existingCorrId);

        doAnswer(invocation -> {
            assertEquals(existingCorrId, MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID));
            assertNotNull(MDC.get(CorrelationIdFilter.MDC_EXECUTION_ID));
            assertEquals(existingCorrId, DataAccessExecutionContext.getCorrelationId());
            return null;
        }).when(filterChain).doFilter(request, response);

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setHeader(eq(CorrelationIdFilter.CORRELATION_ID_HEADER), eq(existingCorrId));
        verify(response).setHeader(eq(CorrelationIdFilter.EXECUTION_ID_HEADER), anyString());

        // Verify cleanup in finally block
        assertNull(MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID));
        assertNull(MDC.get(CorrelationIdFilter.MDC_EXECUTION_ID));
        assertNull(DataAccessExecutionContext.getCorrelationId());
    }

    @Test
    @DisplayName("Should generate new Correlation-Id when header is missing and cleanup after request")
    void testGeneratedCorrelationId() throws Exception {
        when(request.getHeader(CorrelationIdFilter.CORRELATION_ID_HEADER)).thenReturn(null);

        doAnswer(invocation -> {
            assertNotNull(MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID));
            assertNotNull(MDC.get(CorrelationIdFilter.MDC_EXECUTION_ID));
            assertNotNull(DataAccessExecutionContext.getCorrelationId());
            return null;
        }).when(filterChain).doFilter(request, response);

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setHeader(eq(CorrelationIdFilter.CORRELATION_ID_HEADER), anyString());
        verify(response).setHeader(eq(CorrelationIdFilter.EXECUTION_ID_HEADER), anyString());

        assertNull(MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID));
        assertNull(DataAccessExecutionContext.getCorrelationId());
    }
}
