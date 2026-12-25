package com.ecommerce.platform.data.jdbc.update;

import com.ecommerce.platform.data.api.UpdateRequest;
import com.ecommerce.platform.data.api.UpdateResponse;
import com.ecommerce.platform.data.api.UpdateResult;

import java.util.Map;

/**
 * High-performance, safe update/insert/delete executor abstraction.
 */
public interface JdbcUpdateExecutor {

    UpdateResult update(UpdateRequest request);

    UpdateResponse executeUpdate(UpdateRequest request);

    int update(String sql, Object... params);

    int update(String sql, Map<String, Object> params);

    UpdateResult updateAndReturnGeneratedKeys(String sql, Map<String, Object> params, String... keyColumns);
}
