package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.identity.domain.IamAuthAudit;
import com.ecommerce.platform.identity.util.DataSanitizer;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Setter
@NoArgsConstructor
public class AuthAuditRepositoryImpl implements AuthAuditRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<IamAuthAudit> ROW_MAPPER = (rs, rowNum) -> {
        IamAuthAudit a = new IamAuthAudit();
        a.setId(rs.getLong("id"));
        a.setReferenceId(rs.getString("reference_id"));
        long userId = rs.getLong("user_id");
        a.setUserId(rs.wasNull() ? null : userId);
        a.setEventCode(rs.getString("event_code"));
        a.setResultCode(rs.getString("result_code"));
        a.setSource(rs.getString("source"));
        a.setIpAddress(rs.getString("ip_address"));
        a.setUserAgent(rs.getString("user_agent"));
        a.setCorrelationId(rs.getString("correlation_id"));
        a.setMetadataJson(rs.getString("metadata_json"));
        a.setActor(rs.getString("actor"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        a.setCreatedAt(createdAt != null ? createdAt.toInstant() : null);
        return a;
    };

    @Override
    public IamAuthAudit save(IamAuthAudit audit) {
        String sql = "INSERT INTO identity.iam_auth_audit (reference_id, user_id, event_code, " +
                "result_code, source, ip_address, user_agent, correlation_id, metadata_json, created_at, actor) " +
                "VALUES (?, ?, ?, ?, ?, NULLIF(?, '')::inet, ?, ?, NULLIF(?, '')::jsonb, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (audit.getCreatedAt() == null) {
            audit.setCreatedAt(now);
        }

        Long id = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1),
                audit.getReferenceId(),
                audit.getUserId(),
                audit.getEventCode(),
                audit.getResultCode(),
                audit.getSource(),
                DataSanitizer.sanitizeIp(audit.getIpAddress()),
                audit.getUserAgent(),
                audit.getCorrelationId(),
                DataSanitizer.sanitizeJson(audit.getMetadataJson()),
                Timestamp.from(audit.getCreatedAt()),
                audit.getActor()
        );

        audit.setId(id);
        return audit;
    }

    @Override
    public List<IamAuthAudit> findByUserReferenceId(String userReferenceId, int limit) {
        String sql = "SELECT * FROM identity.iam_auth_audit WHERE source = ? ORDER BY created_at DESC LIMIT ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userReferenceId, limit);
    }

    @Override
    public List<IamAuthAudit> findByAction(String action, int limit) {
        String sql = "SELECT * FROM identity.iam_auth_audit WHERE event_code = ? ORDER BY created_at DESC LIMIT ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, action, limit);
    }

    @Override
    public PageResult<IamAuthAudit> search(String userReferenceId, String eventCode, PageRequest pageRequest) {
        StringBuilder sql = new StringBuilder("SELECT * FROM identity.iam_auth_audit WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (userReferenceId != null && !userReferenceId.isBlank()) {
            sql.append(" AND source = ?");
            params.add(userReferenceId);
        }
        if (eventCode != null && !eventCode.isBlank()) {
            sql.append(" AND event_code = ?");
            params.add(eventCode);
        }
        sql.append(" ORDER BY created_at DESC");

        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
    }
}
