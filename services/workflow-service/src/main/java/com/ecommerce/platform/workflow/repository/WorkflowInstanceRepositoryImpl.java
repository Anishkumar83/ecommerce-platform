package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.workflow.domain.WorkflowInstance;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceSearchRequest;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class WorkflowInstanceRepositoryImpl implements WorkflowInstanceRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<WorkflowInstance> ROW_MAPPER = (rs, rowNum) -> {
        WorkflowInstance i = new WorkflowInstance();
        i.setId(rs.getLong("id"));
        i.setReferenceId(rs.getString("reference_id"));
        i.setWorkflowDefinitionId(rs.getLong("workflow_definition_id"));
        i.setWorkflowCode(rs.getString("workflow_code"));
        i.setWorkflowVersion(rs.getLong("workflow_version"));
        i.setBusinessReferenceId(rs.getString("business_reference_id"));
        i.setBusinessType(rs.getString("business_type"));
        i.setCurrentState(rs.getString("current_state"));
        i.setStatusCode(rs.getString("status_code"));
        i.setActiveCode(rs.getString("active_code"));
        i.setStartedBy(rs.getString("started_by"));
        Timestamp sa = rs.getTimestamp("started_at");
        i.setStartedAt(sa != null ? sa.toInstant() : null);
        Timestamp la = rs.getTimestamp("last_activity_at");
        i.setLastActivityAt(la != null ? la.toInstant() : null);
        Timestamp coma = rs.getTimestamp("completed_at");
        i.setCompletedAt(coma != null ? coma.toInstant() : null);
        i.setCorrelationId(rs.getString("correlation_id"));
        i.setVersion(rs.getLong("version"));
        i.setCreatedBy(rs.getString("created_by"));
        Timestamp ca = rs.getTimestamp("created_at");
        i.setCreatedAt(ca != null ? ca.toInstant() : null);
        i.setUpdatedBy(rs.getString("updated_by"));
        Timestamp ua = rs.getTimestamp("updated_at");
        i.setUpdatedAt(ua != null ? ua.toInstant() : null);
        return i;
    };

    @Override
    public WorkflowInstance save(WorkflowInstance instance) {
        String sql = "INSERT INTO workflow.workflow_instance (reference_id, workflow_definition_id, workflow_code, " +
                "workflow_version, business_reference_id, business_type, current_state, status_code, active_code, " +
                "started_by, started_at, last_activity_at, completed_at, correlation_id, version, created_by, created_at, updated_by, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (instance.getCreatedAt() == null) instance.setCreatedAt(now);
        if (instance.getUpdatedAt() == null) instance.setUpdatedAt(now);
        if (instance.getStartedAt() == null) instance.setStartedAt(now);
        if (instance.getLastActivityAt() == null) instance.setLastActivityAt(now);
        if (instance.getVersion() == null) instance.setVersion(0L);

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                instance.getReferenceId(),
                instance.getWorkflowDefinitionId(),
                instance.getWorkflowCode(),
                instance.getWorkflowVersion(),
                instance.getBusinessReferenceId(),
                instance.getBusinessType(),
                instance.getCurrentState(),
                instance.getStatusCode(),
                instance.getActiveCode(),
                instance.getStartedBy(),
                Timestamp.from(instance.getStartedAt()),
                Timestamp.from(instance.getLastActivityAt()),
                instance.getCompletedAt() != null ? Timestamp.from(instance.getCompletedAt()) : null,
                instance.getCorrelationId(),
                instance.getVersion(),
                instance.getCreatedBy(),
                Timestamp.from(instance.getCreatedAt()),
                instance.getUpdatedBy(),
                Timestamp.from(instance.getUpdatedAt())
        );
        instance.setId(id);
        return instance;
    }

    @Override
    public int update(WorkflowInstance instance) {
        String sql = "UPDATE workflow.workflow_instance SET current_state = ?, status_code = ?, active_code = ?, " +
                "last_activity_at = ?, completed_at = ?, correlation_id = ?, version = version + 1, updated_by = ?, updated_at = ? " +
                "WHERE id = ? AND version = ?";

        Instant now = Instant.now();
        instance.setUpdatedAt(now);
        instance.setLastActivityAt(now);

        int updated = jdbcUpdateExecutor.update(
                sql,
                instance.getCurrentState(),
                instance.getStatusCode(),
                instance.getActiveCode(),
                Timestamp.from(instance.getLastActivityAt()),
                instance.getCompletedAt() != null ? Timestamp.from(instance.getCompletedAt()) : null,
                instance.getCorrelationId(),
                instance.getUpdatedBy(),
                Timestamp.from(instance.getUpdatedAt()),
                instance.getId(),
                instance.getVersion()
        );
        if (updated > 0) {
            instance.setVersion(instance.getVersion() + 1);
        }
        return updated;
    }

    @Override
    public Optional<WorkflowInstance> findById(Long id) {
        String sql = "SELECT * FROM workflow.workflow_instance WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<WorkflowInstance> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM workflow.workflow_instance WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<WorkflowInstance> findByBusinessReferenceIdAndWorkflowCode(String businessReferenceId, String workflowCode) {
        String sql = "SELECT * FROM workflow.workflow_instance WHERE business_reference_id = ? AND workflow_code = ? " +
                "ORDER BY id DESC LIMIT 1";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, businessReferenceId, workflowCode);
    }

    @Override
    public Optional<WorkflowInstance> findActiveByBusinessReferenceIdAndWorkflowCode(String businessReferenceId, String workflowCode) {
        String sql = "SELECT * FROM workflow.workflow_instance WHERE business_reference_id = ? AND workflow_code = ? " +
                "AND status_code IN ('NOT_STARTED', 'IN_PROGRESS', 'PAUSED', 'COMPENSATING') AND active_code = 'ACTV' " +
                "ORDER BY id DESC LIMIT 1";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, businessReferenceId, workflowCode);
    }

    @Override
    public PageResult<WorkflowInstance> search(WorkflowInstanceSearchRequest request) {
        StringBuilder sql = new StringBuilder("SELECT * FROM workflow.workflow_instance WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (request.getWorkflowCode() != null && !request.getWorkflowCode().isBlank()) {
            sql.append(" AND workflow_code = ?");
            params.add(request.getWorkflowCode().trim());
        }
        if (request.getBusinessReferenceId() != null && !request.getBusinessReferenceId().isBlank()) {
            sql.append(" AND business_reference_id ILIKE ?");
            params.add("%" + request.getBusinessReferenceId().trim() + "%");
        }
        if (request.getBusinessType() != null && !request.getBusinessType().isBlank()) {
            sql.append(" AND business_type = ?");
            params.add(request.getBusinessType().trim());
        }
        if (request.getCurrentState() != null && !request.getCurrentState().isBlank()) {
            sql.append(" AND current_state = ?");
            params.add(request.getCurrentState().trim());
        }
        if (request.getStatusCode() != null && !request.getStatusCode().isBlank()) {
            sql.append(" AND status_code = ?");
            params.add(request.getStatusCode().trim());
        }
        if (request.getActiveCode() != null && !request.getActiveCode().isBlank()) {
            sql.append(" AND active_code = ?");
            params.add(request.getActiveCode().trim());
        }
        if (request.getCorrelationId() != null && !request.getCorrelationId().isBlank()) {
            sql.append(" AND correlation_id = ?");
            params.add(request.getCorrelationId().trim());
        }

        sql.append(" ORDER BY id DESC");
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
    }

    @Override
    public long countTotal() {
        return jdbcQueryExecutor.queryForObject("SELECT COUNT(*) FROM workflow.workflow_instance", (rs, rowNum) -> rs.getLong(1));
    }

    @Override
    public long countByStatusCode(String statusCode) {
        return jdbcQueryExecutor.queryForObject(
                "SELECT COUNT(*) FROM workflow.workflow_instance WHERE status_code = ?",
                (rs, rowNum) -> rs.getLong(1),
                statusCode
        );
    }

    @Override
    public long countByWorkflowCode(String workflowCode) {
        return jdbcQueryExecutor.queryForObject(
                "SELECT COUNT(*) FROM workflow.workflow_instance WHERE workflow_code = ?",
                (rs, rowNum) -> rs.getLong(1),
                workflowCode
        );
    }

    @Override
    public Map<String, Long> getStatusDistribution() {
        String sql = "SELECT status_code, COUNT(*) as cnt FROM workflow.workflow_instance GROUP BY status_code";
        List<Map<String, Object>> rows = jdbcQueryExecutor.queryForList(sql);
        Map<String, Long> dist = new HashMap<>();
        for (Map<String, Object> r : rows) {
            String sc = (String) r.get("status_code");
            Number cnt = (Number) r.get("cnt");
            if (sc != null && cnt != null) {
                dist.put(sc, cnt.longValue());
            }
        }
        return dist;
    }

    @Override
    public Map<String, Long> getWorkflowDistribution() {
        String sql = "SELECT workflow_code, COUNT(*) as cnt FROM workflow.workflow_instance GROUP BY workflow_code";
        List<Map<String, Object>> rows = jdbcQueryExecutor.queryForList(sql);
        Map<String, Long> dist = new HashMap<>();
        for (Map<String, Object> r : rows) {
            String wc = (String) r.get("workflow_code");
            Number cnt = (Number) r.get("cnt");
            if (wc != null && cnt != null) {
                dist.put(wc, cnt.longValue());
            }
        }
        return dist;
    }
}
