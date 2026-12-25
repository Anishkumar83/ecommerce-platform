package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.identity.domain.IamPasswordReset;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class PasswordResetRepositoryImpl implements PasswordResetRepository {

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

    @Override
    public IamPasswordReset save(IamPasswordReset reset) {
        String sql = "INSERT INTO identity.iam_password_reset (reference_id, user_id, token_hash, expires_at, " +
                "used_at, status_code, active_code, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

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

        Long id = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1),
                reset.getReferenceId(),
                reset.getUserId(),
                reset.getTokenHash(),
                Timestamp.from(reset.getExpiresAt()),
                reset.getUsedAt() != null ? Timestamp.from(reset.getUsedAt()) : null,
                reset.getStatusCode(),
                reset.getActiveCode(),
                Timestamp.from(reset.getCreatedAt())
        );

        reset.setId(id);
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
