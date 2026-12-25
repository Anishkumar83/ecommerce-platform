package com.ecommerce.platform.party.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.party.domain.PartyAudit;
import com.ecommerce.platform.party.dto.request.PartyAuditSearchRequest;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class PartyAuditRepositoryImpl implements PartyAuditRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<PartyAudit> ROW_MAPPER = (rs, rowNum) -> {
        PartyAudit a = new PartyAudit();
        a.setId(rs.getLong("id"));
        a.setReferenceId(rs.getString("reference_id"));
        long pId = rs.getLong("party_id");
        a.setPartyId(rs.wasNull() ? null : pId);
        a.setEventType(rs.getString("event_type"));
        a.setEventName(rs.getString("event_name"));
        a.setEntityType(rs.getString("entity_type"));
        a.setEntityId(rs.getString("entity_id"));
        a.setActor(rs.getString("actor"));
        a.setSource(rs.getString("source"));
        a.setCorrelationId(rs.getString("correlation_id"));
        a.setExecutionId(rs.getString("execution_id"));
        a.setOldData(rs.getString("old_data"));
        a.setNewData(rs.getString("new_data"));
        a.setChangedFields(rs.getString("changed_fields"));
        Timestamp ca = rs.getTimestamp("created_at");
        a.setCreatedAt(ca != null ? ca.toInstant() : null);
        return a;
    };

    @Override
    public PartyAudit save(PartyAudit audit) {
        String sql = "INSERT INTO party_mgmt.party_audit (reference_id, party_id, event_type, event_name, " +
                "entity_type, entity_id, actor, source, correlation_id, execution_id, " +
                "old_data, new_data, changed_fields, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?::jsonb, ?::jsonb, ?) RETURNING id";

        Instant now = Instant.now();
        if (audit.getCreatedAt() == null) audit.setCreatedAt(now);

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                audit.getReferenceId(),
                audit.getPartyId(),
                audit.getEventType(),
                audit.getEventName(),
                audit.getEntityType(),
                audit.getEntityId(),
                audit.getActor(),
                audit.getSource(),
                audit.getCorrelationId(),
                audit.getExecutionId(),
                audit.getOldData(),
                audit.getNewData(),
                audit.getChangedFields(),
                Timestamp.from(audit.getCreatedAt())
        );
        audit.setId(id);
        return audit;
    }

    @Override
    public Optional<PartyAudit> findById(Long id) {
        String sql = "SELECT * FROM party_mgmt.party_audit WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<PartyAudit> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM party_mgmt.party_audit WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public PageResult<PartyAudit> search(PartyAuditSearchRequest request, Long partyId) {
        StringBuilder sql = new StringBuilder("SELECT * FROM party_mgmt.party_audit WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (partyId != null) {
            sql.append(" AND party_id = ?");
            params.add(partyId);
        }
        if (request.getEntityType() != null && !request.getEntityType().isBlank()) {
            sql.append(" AND entity_type = ?");
            params.add(request.getEntityType());
        }
        if (request.getEntityId() != null && !request.getEntityId().isBlank()) {
            sql.append(" AND entity_id = ?");
            params.add(request.getEntityId());
        }
        if (request.getEventType() != null && !request.getEventType().isBlank()) {
            sql.append(" AND event_type = ?");
            params.add(request.getEventType());
        }
        if (request.getActor() != null && !request.getActor().isBlank()) {
            sql.append(" AND actor ILIKE ?");
            params.add("%" + request.getActor().trim() + "%");
        }
        if (request.getCorrelationId() != null && !request.getCorrelationId().isBlank()) {
            sql.append(" AND correlation_id = ?");
            params.add(request.getCorrelationId());
        }

        sql.append(" ORDER BY id DESC");
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
    }
}
