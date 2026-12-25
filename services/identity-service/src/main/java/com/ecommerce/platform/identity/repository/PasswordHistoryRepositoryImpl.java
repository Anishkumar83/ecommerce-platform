package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.TableMetadata;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.support.Timestamps;
import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamPasswordHistory;
import com.ecommerce.platform.identity.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Setter
@NoArgsConstructor
public class PasswordHistoryRepositoryImpl implements PasswordHistoryRepository {

    private CrudExecutor<IamPasswordHistory, Long> crudExecutor;
    private JdbcQueryExecutor jdbcQueryExecutor;

    public static final RowMapper<IamPasswordHistory> ROW_MAPPER = (rs, rowNum) -> {
        IamPasswordHistory h = new IamPasswordHistory();
        h.setId(rs.getLong("id"));
        h.setReferenceId(rs.getString("reference_id"));
        h.setUserId(rs.getLong("user_id"));
        h.setPasswordHash(rs.getString("password_hash"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        h.setCreatedAt(createdAt != null ? createdAt.toInstant() : null);
        return h;
    };

    private static final TableMetadata<IamPasswordHistory, Long> METADATA = TableMetadata.<IamPasswordHistory, Long>builder()
            .tableName("identity.iam_password_history")
            .idExtractor(IamPasswordHistory::getId)
            .columnExtractor(PasswordHistoryRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(IamPasswordHistory history) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", history.getReferenceId());
        columns.put("user_id", history.getUserId());
        columns.put("password_hash", history.getPasswordHash());
        columns.put("created_at", Timestamps.toTimestamp(history.getCreatedAt()));
        return columns;
    }

    @Override
    public IamPasswordHistory save(IamPasswordHistory history) {
        Instant now = Instant.now();
        if (history.getCreatedAt() == null) {
            history.setCreatedAt(now);
        }
        if (history.getReferenceId() == null) {
            history.setReferenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PASSWORD_HISTORY));
        }

        history.setId(crudExecutor.create(history, METADATA));
        return history;
    }

    @Override
    public List<IamPasswordHistory> findRecentByUserId(Long userId, int limit) {
        String sql = "SELECT * FROM identity.iam_password_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userId, limit);
    }
}
