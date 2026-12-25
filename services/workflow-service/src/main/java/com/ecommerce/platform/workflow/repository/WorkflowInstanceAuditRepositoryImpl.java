package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceAudit;
import com.ecommerce.platform.workflow.dto.request.WorkflowAuditSearchRequest;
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
public class WorkflowInstanceAuditRepositoryImpl implements WorkflowInstanceAuditRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<WorkflowInstanceAudit> ROW_MAPPER = (rs, rowNum) -> {
        WorkflowInstanceAudit a = new WorkflowInstanceAudit();
        a.setId(rs.getLong("id"));
        a.setReferenceId(rs.getString("reference_id"));
        a.setWorkflowInstanceId(rs.getLong("workflow_instance_id"));
        a.setStateCode(rs.getString("state_code"));
        a.setEventCode(rs.getString("event_code"));
        a.setActionCode(rs.getString("action_code"));
        a.setFromState(rs.getString("from_state"));
        a.setToState(rs.getString("to_state"));
        a.setStatusCode(rs.getString("status_code"));
        a.setTaskReferenceId(rs.getString("task_reference_id"));
        a.setServiceCode(rs.getString("service_code"));
        a.setOperationCode(rs.getString("operation_code"));
        a.setHandlerType(rs.getString("handler_type"));
        a.setAttemptNumber(rs.getInt("attempt_number"));
        Timestamp sa = rs.getTimestamp("started_at");
        a.setStartedAt(sa != null ? sa.toInstant() : null);
        Timestamp ca = rs.getTimestamp("completed_at");
        a.setCompletedAt(ca != null ? ca.toInstant() : null);
        long dur = rs.getLong("duration_ms");
        a.setDurationMs(rs.wasNull() ? null : dur);
        a.setErrorCode(rs.getString("error_code"));
        a.setErrorMessage(rs.getString("error_message"));
        boolean rtr = rs.getBoolean("retryable");
        a.setRetryable(rs.wasNull() ? null : rtr);
        a.setRequestMetadataJson(rs.getString("request_metadata_json"));
        a.setResponseMetadataJson(rs.getString("response_metadata_json"));
        a.setAuditDataJson(rs.getString("audit_data_json"));
        a.setPerformedBy(rs.getString("performed_by"));
        a.setCorrelationId(rs.getString("correlation_id"));
        a.setExecutionId(rs.getString("execution_id"));
        a.setIpAddress(rs.getString("ip_address"));
        Timestamp cra = rs.getTimestamp("created_at");
        a.setCreatedAt(cra != null ? cra.toInstant() : null);
        return a;
    };

    @Override
    public WorkflowInstanceAudit save(WorkflowInstanceAudit audit) {
        String sql = "INSERT INTO workflow.workflow_instance_audit (" +
                "reference_id, workflow_instance_id, state_code, event_code, action_code, " +
                "from_state, to_state, status_code, task_reference_id, service_code, operation_code, " +
                "handler_type, attempt_number, started_at, completed_at, duration_ms, error_code, " +
                "error_message, retryable, request_metadata_json, response_metadata_json, audit_data_json, " +
                "performed_by, correlation_id, execution_id, ip_address, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?::jsonb, ?::jsonb, ?, ?, ?, ?, ?) " +
                "RETURNING id";

        Instant now = Instant.now();
        if (audit.getStartedAt() == null) audit.setStartedAt(now);
        if (audit.getCreatedAt() == null) audit.setCreatedAt(now);
        if (audit.getAttemptNumber() == null) audit.setAttemptNumber(1);

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                audit.getReferenceId(),
                audit.getWorkflowInstanceId(),
                audit.getStateCode(),
                audit.getEventCode(),
                audit.getActionCode(),
                audit.getFromState(),
                audit.getToState(),
                audit.getStatusCode(),
                audit.getTaskReferenceId(),
                audit.getServiceCode(),
                audit.getOperationCode(),
                audit.getHandlerType(),
                audit.getAttemptNumber(),
                Timestamp.from(audit.getStartedAt()),
                audit.getCompletedAt() != null ? Timestamp.from(audit.getCompletedAt()) : null,
                audit.getDurationMs(),
                audit.getErrorCode(),
                audit.getErrorMessage(),
                audit.getRetryable(),
                audit.getRequestMetadataJson() != null ? audit.getRequestMetadataJson() : "{}",
                audit.getResponseMetadataJson() != null ? audit.getResponseMetadataJson() : "{}",
                audit.getAuditDataJson() != null ? audit.getAuditDataJson() : "{}",
                audit.getPerformedBy(),
                audit.getCorrelationId(),
                audit.getExecutionId(),
                audit.getIpAddress(),
                Timestamp.from(audit.getCreatedAt())
        );
        audit.setId(id);
        return audit;
    }

    @Override
    public Optional<WorkflowInstanceAudit> findById(Long id) {
        String sql = "SELECT * FROM workflow.workflow_instance_audit WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<WorkflowInstanceAudit> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM workflow.workflow_instance_audit WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public List<WorkflowInstanceAudit> findRecentByInstanceId(Long workflowInstanceId, int limit) {
        String sql = "SELECT * FROM workflow.workflow_instance_audit WHERE workflow_instance_id = ? " +
                "ORDER BY id DESC LIMIT ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, workflowInstanceId, limit);
    }

    @Override
    public PageResult<WorkflowInstanceAudit> search(WorkflowAuditSearchRequest request) {
        StringBuilder sql = new StringBuilder("SELECT * FROM workflow.workflow_instance_audit WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (request.getWorkflowInstanceId() != null) {
            sql.append(" AND workflow_instance_id = ?");
            params.add(request.getWorkflowInstanceId());
        }
        if (request.getStateCode() != null && !request.getStateCode().isBlank()) {
            sql.append(" AND state_code = ?");
            params.add(request.getStateCode().trim());
        }
        if (request.getEventCode() != null && !request.getEventCode().isBlank()) {
            sql.append(" AND event_code = ?");
            params.add(request.getEventCode().trim());
        }
        if (request.getStatusCode() != null && !request.getStatusCode().isBlank()) {
            sql.append(" AND status_code = ?");
            params.add(request.getStatusCode().trim());
        }
        if (request.getPerformedBy() != null && !request.getPerformedBy().isBlank()) {
            sql.append(" AND performed_by ILIKE ?");
            params.add("%" + request.getPerformedBy().trim() + "%");
        }
        if (request.getCorrelationId() != null && !request.getCorrelationId().isBlank()) {
            sql.append(" AND correlation_id = ?");
            params.add(request.getCorrelationId().trim());
        }

        sql.append(" ORDER BY id DESC");
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
    }
}
