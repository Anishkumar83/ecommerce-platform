package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.identity.domain.IamLoginAttempt;
import com.ecommerce.platform.identity.util.DataSanitizer;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

@Setter
@NoArgsConstructor
public class LoginAttemptRepositoryImpl implements LoginAttemptRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;

    public static final RowMapper<IamLoginAttempt> ROW_MAPPER = (rs, rowNum) -> {
        IamLoginAttempt a = new IamLoginAttempt();
        a.setId(rs.getLong("id"));
        a.setReferenceId(rs.getString("reference_id"));
        a.setUsername(rs.getString("username"));
        a.setAttemptType(rs.getString("attempt_type"));
        a.setResultCode(rs.getString("result_code"));
        a.setFailureReasonCode(rs.getString("failure_reason_code"));
        a.setIpAddress(rs.getString("ip_address"));
        a.setUserAgent(rs.getString("user_agent"));
        Timestamp attemptedAt = rs.getTimestamp("attempted_at");
        a.setAttemptedAt(attemptedAt != null ? attemptedAt.toInstant() : null);
        return a;
    };

    @Override
    public IamLoginAttempt save(IamLoginAttempt attempt) {
        String sql = "INSERT INTO identity.iam_login_attempt (reference_id, username, attempt_type, " +
                "result_code, failure_reason_code, ip_address, user_agent, attempted_at, created_at) " +
                "VALUES (?, ?, ?, ?, ?, NULLIF(?, '')::inet, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (attempt.getAttemptedAt() == null) {
            attempt.setAttemptedAt(now);
        }
        if (attempt.getAttemptType() == null) {
            attempt.setAttemptType("PASSWORD");
        }

        Long id = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1),
                attempt.getReferenceId(),
                attempt.getUsername(),
                attempt.getAttemptType(),
                attempt.getResultCode(),
                attempt.getFailureReasonCode(),
                DataSanitizer.sanitizeIp(attempt.getIpAddress()),
                attempt.getUserAgent(),
                Timestamp.from(attempt.getAttemptedAt()),
                Timestamp.from(now)
        );

        attempt.setId(id);
        return attempt;
    }

    @Override
    public List<IamLoginAttempt> findRecentAttempts(String username, int limit) {
        String sql = "SELECT * FROM identity.iam_login_attempt WHERE username = ? ORDER BY attempted_at DESC LIMIT ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, username, limit);
    }

    @Override
    public long countRecentFailedAttempts(String username, Instant since) {
        String sql = "SELECT COUNT(*) FROM identity.iam_login_attempt WHERE username = ? AND result_code = 'FAILURE' AND attempted_at >= ?";
        Long count = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1), username, Timestamp.from(since));
        return count != null ? count : 0L;
    }
}
