package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamPasswordHistory;
import com.ecommerce.platform.identity.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

@Setter
@NoArgsConstructor
public class PasswordHistoryRepositoryImpl implements PasswordHistoryRepository {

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

    @Override
    public IamPasswordHistory save(IamPasswordHistory history) {
        String sql = "INSERT INTO identity.iam_password_history (reference_id, user_id, password_hash, created_at) " +
                "VALUES (?, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (history.getCreatedAt() == null) {
            history.setCreatedAt(now);
        }
        if (history.getReferenceId() == null) {
            history.setReferenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PASSWORD_HISTORY));
        }

        Long id = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1),
                history.getReferenceId(),
                history.getUserId(),
                history.getPasswordHash(),
                Timestamp.from(history.getCreatedAt())
        );

        history.setId(id);
        return history;
    }

    @Override
    public List<IamPasswordHistory> findRecentByUserId(Long userId, int limit) {
        String sql = "SELECT * FROM identity.iam_password_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userId, limit);
    }
}
