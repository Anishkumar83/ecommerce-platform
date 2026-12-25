package com.ecommerce.platform.data.resolver;

import com.ecommerce.platform.data.api.ExecutionOptions;
import com.ecommerce.platform.data.api.QueryRequest;
import com.ecommerce.platform.data.api.UpdateRequest;
import com.ecommerce.platform.data.api.UpdateResult;
import com.ecommerce.platform.data.exception.DataAccessConfigurationException;
import com.ecommerce.platform.data.jdbc.batch.JdbcBatchExecutor;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class JdbcOperationResolverTest {

    private JdbcQueryExecutor queryExecutor;
    private JdbcUpdateExecutor updateExecutor;
    private JdbcBatchExecutor batchExecutor;
    private JdbcOperationResolver resolver;

    @BeforeEach
    void setup() {
        queryExecutor = mock(JdbcQueryExecutor.class);
        updateExecutor = mock(JdbcUpdateExecutor.class);
        batchExecutor = mock(JdbcBatchExecutor.class);

        List<JdbcOperationHandler<?, ?>> handlers = List.of(
                new QueryOperationHandler(queryExecutor),
                new UpdateOperationHandler(updateExecutor),
                new BatchOperationHandler(batchExecutor)
        );

        resolver = new JdbcOperationResolver(handlers);
    }

    @Test
    @DisplayName("Resolves QUERY handler and dispatches query")
    void testResolveQuery() {
        QueryRequest<String> request = QueryRequest.of("SELECT 1", (rs, n) -> "1");
        doReturn(List.of("1")).when(queryExecutor).query(any());

        List<String> result = resolver.execute(OperationType.QUERY, request, ExecutionOptions.DEFAULT);
        assertEquals(List.of("1"), result);
        verify(queryExecutor).query(any());
    }

    @Test
    @DisplayName("Resolves UPDATE handler and dispatches update")
    void testResolveUpdate() {
        UpdateRequest request = UpdateRequest.of("UPDATE test SET x = 1");
        when(updateExecutor.update(any(UpdateRequest.class))).thenReturn(UpdateResult.of(1));

        UpdateResult result = resolver.execute(OperationType.UPDATE, request, ExecutionOptions.DEFAULT);
        assertEquals(1, result.getAffectedRows());
        verify(updateExecutor).update(any(UpdateRequest.class));
    }

    @Test
    @DisplayName("Throws DataAccessConfigurationException when no handler matches operation")
    void testUnregisteredOperationThrows() {
        OperationType unknown = OperationType.of("UNKNOWN_OP");
        assertThrows(DataAccessConfigurationException.class, () -> resolver.resolve(unknown));
    }

    @Test
    @DisplayName("Extension point: registers and resolves custom service handler without modifying library")
    void testCustomServiceHandlerRegistration() {
        OperationType orderOp = OperationType.of("ORDER_SPECIFIC");

        JdbcOperationHandler<String, String> customHandler = new JdbcOperationHandler<>() {
            @Override
            public boolean supports(OperationType operationType) {
                return orderOp.name().equalsIgnoreCase(operationType.name());
            }

            @Override
            public String execute(String request, ExecutionOptions options) {
                return "PROCESSED_ORDER_" + request;
            }

            @Override
            public OperationType getOperationType() {
                return orderOp;
            }
        };

        resolver.registerHandler(customHandler);

        JdbcOperationHandler<String, String> resolved = resolver.resolve(orderOp);
        assertNotNull(resolved);
        String output = resolver.execute(orderOp, "ORD-999", ExecutionOptions.DEFAULT);
        assertEquals("PROCESSED_ORDER_ORD-999", output);
    }
}
