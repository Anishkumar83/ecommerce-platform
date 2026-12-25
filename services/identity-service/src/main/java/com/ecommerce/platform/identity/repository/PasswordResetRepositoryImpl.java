package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.TableMetadata;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.support.Timestamps;
import com.ecommerce.platform.identity.domain.IamPasswordReset;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class PasswordResetRepositoryImpl implements PasswordResetRepository {

    private CrudExecutor<IamPasswordReset, Long> crudExecutor;
    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    public static final RowMapper<IamPasswordReset> ROW_MAPPER = (rs, rowNum) -> {
        IamPasswordReset r = new IamPasswordReset();
        r.setId(rs.getLong("id"));
        r.setReferenceId(rs.getString("reference_id"));
        r.setUserId(rs.getLong("user_id"));
        r.setTokenHash(rs.getString("token_hash"));
        Timestamp expiresAt = rs.getTimestamp("expires_at");
        r.setExpiresAt(expiresAt != null ? expiresAt.toInstant() : null);
        Timestamp usedAt = rs.getTimestamp("used_at");
        r.setUsedAt(usedAt != null ? usedAt.toInstant() : null);
        r.setStatusCode(rs.getString("status_code"));
        r.setActiveCode(rs.getString("active_code"));
        r.setUsed("USED".equalsIgnoreCase(rs.getString("status_code")) || usedAt != null);
        Timestamp createdAt = rs.getTimestamp("created_at");
        r.setCreatedAt(createdAt != null ? createdAt.toInstant() : null);
        return r;
    };

    private static final TableMetadata<IamPasswordReset, Long> METADATA = TableMetadata.<IamPasswordReset, Long>builder()
            .tableName("identity.iam_password_reset")
            .idExtractor(IamPasswordReset::getId)
            .columnExtractor(PasswordResetRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(IamPasswordReset reset) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", reset.getReferenceId());
        columns.put("user_id", reset.getUserId());
        columns.put("token_hash", reset.getTokenHash());
        columns.put("expires_at", Timestamps.toTimestamp(reset.getExpiresAt()));
        columns.put("used_at", Timestamps.toTimestamp(reset.getUsedAt()));
        columns.put("status_code", reset.getStatusCode());
        columns.put("active_code", reset.getActiveCode());
        columns.put("created_at", Timestamps.toTimestamp(reset.getCreatedAt()));
        return columns;
    }

    @Override
    public IamPasswordReset save(IamPasswordReset reset) {
        Instant now = Instant.now();
        if (reset.getCreatedAt() == null) {
            reset.setCreatedAt(now);
        }
        if (reset.getStatusCode() == null) {
            reset.setStatusCode("ACTIVE");
        }
        if (reset.getActiveCode() == null) {
            reset.setActiveCode("ACTV");
        }

        reset.setId(crudExecutor.create(reset, METADATA));
        return reset;
    }

    @Override
    public Optional<IamPasswordReset> findByTokenHash(String tokenHash) {
        String sql = "SELECT * FROM identity.iam_password_reset WHERE token_hash = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, tokenHash);
    }

    @Override
    public void markAsUsed(String tokenHash) {
        String sql = "UPDATE identity.iam_password_reset SET status_code = 'USED', active_code = 'INAC', used_at = ? WHERE token_hash = ?";
        jdbcUpdateExecutor.update(sql, Timestamp.from(Instant.now()), tokenHash);
    }

    @Override
    public void invalidateUserTokens(Long userId) {
        String sql = "UPDATE identity.iam_password_reset SET status_code = 'EXPIRED', active_code = 'INAC' WHERE user_id = ? AND status_code = 'ACTIVE'";
        jdbcUpdateExecutor.update(sql, userId);
    }
}
