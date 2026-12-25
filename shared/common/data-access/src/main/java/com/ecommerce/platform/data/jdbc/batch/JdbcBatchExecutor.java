package com.ecommerce.platform.data.jdbc.batch;

import com.ecommerce.platform.data.api.BatchRequest;
import com.ecommerce.platform.data.api.BatchResponse;
import com.ecommerce.platform.data.api.BatchResult;

import java.util.List;
import java.util.Map;

/**
 * High-performance chunked batch execution abstraction.
 */
public interface JdbcBatchExecutor {

    BatchResult executeBatch(BatchRequest request);

    BatchResponse executeBatchResponse(BatchRequest request);

    int[] batchUpdate(String sql, List<Object[]> batchArgs);

    int[] batchUpdateNamed(String sql, List<Map<String, Object>> batchValues);
}
