package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.workflow.dto.response.DailyRunCount;
import com.ecommerce.platform.data.exception.DataAccessOptimisticLockException;
import com.ecommerce.platform.data.filter.FieldWhitelist;
import com.ecommerce.platform.data.filter.FilterCriteria;
import com.ecommerce.platform.data.filter.FilterEngine;
import com.ecommerce.platform.data.filter.FilterGroup;
import com.ecommerce.platform.data.filter.FilterResult;
import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.TableMetadata;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.data.support.Timestamps;
import com.ecommerce.platform.workflow.domain.WorkflowInstance;
import com.ecommerce.platform.workflow.dto.request.WorkflowInstanceSearchRequest;
import com.ecommerce.platform.workflow.exception.WorkflowConcurrencyException;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class WorkflowInstanceRepositoryImpl implements WorkflowInstanceRepository {

    private static final FilterEngine FILTER_ENGINE = new FilterEngine();
    private static final FieldWhitelist SEARCH_FIELDS = FieldWhitelist.of(
            "active_code", "business_reference_id", "business_type", "correlation_id", "current_state", "status_code", "workflow_code");

    private CrudExecutor<WorkflowInstance, Long> crudExecutor;
    private JdbcQueryExecutor jdbcQueryExecutor;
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

    private static final TableMetadata<WorkflowInstance, Long> INSERT_METADATA = TableMetadata.<WorkflowInstance, Long>builder()
            .tableName("workflow.workflow_instance")
            .idExtractor(WorkflowInstance::getId)
            .versionColumnName("version")
            .versionExtractor(WorkflowInstance::getVersion)
            .columnExtractor(WorkflowInstanceRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    // Only caller-editable columns: anything else on a possibly stale entity must not be written back.
    private static final TableMetadata<WorkflowInstance, Long> UPDATE_METADATA = TableMetadata.<WorkflowInstance, Long>builder()
            .tableName("workflow.workflow_instance")
            .idExtractor(WorkflowInstance::getId)
            .versionColumnName("version")
            .versionExtractor(WorkflowInstance::getVersion)
            .columnExtractor(WorkflowInstanceRepositoryImpl::updateColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(WorkflowInstance instance) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", instance.getReferenceId());
        columns.put("workflow_definition_id", instance.getWorkflowDefinitionId());
        columns.put("workflow_code", instance.getWorkflowCode());
        columns.put("workflow_version", instance.getWorkflowVersion());
        columns.put("business_reference_id", instance.getBusinessReferenceId());
        columns.put("business_type", instance.getBusinessType());
        columns.put("current_state", instance.getCurrentState());
        columns.put("status_code", instance.getStatusCode());
        columns.put("active_code", instance.getActiveCode());
        columns.put("started_by", instance.getStartedBy());
        columns.put("started_at", Timestamps.toTimestamp(instance.getStartedAt()));
        columns.put("last_activity_at", Timestamps.toTimestamp(instance.getLastActivityAt()));
        columns.put("completed_at", Timestamps.toTimestamp(instance.getCompletedAt()));
        columns.put("correlation_id", instance.getCorrelationId());
        columns.put("version", instance.getVersion());
        columns.put("created_at", Timestamps.toTimestamp(instance.getCreatedAt()));
        columns.put("updated_at", Timestamps.toTimestamp(instance.getUpdatedAt()));
        columns.put("created_by", instance.getCreatedBy());
        columns.put("updated_by", instance.getUpdatedBy());
        return columns;
    }

    private static Map<String, Object> updateColumns(WorkflowInstance instance) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("current_state", instance.getCurrentState());
        columns.put("status_code", instance.getStatusCode());
        columns.put("active_code", instance.getActiveCode());
        columns.put("last_activity_at", Timestamps.toTimestamp(instance.getLastActivityAt()));
        columns.put("completed_at", Timestamps.toTimestamp(instance.getCompletedAt()));
        columns.put("correlation_id", instance.getCorrelationId());
        columns.put("updated_by", instance.getUpdatedBy());
        columns.put("updated_at", Timestamps.toTimestamp(instance.getUpdatedAt()));
        return columns;
    }

    @Override
    public WorkflowInstance save(WorkflowInstance instance) {
        Instant now = Instant.now();
        if (instance.getCreatedAt() == null) instance.setCreatedAt(now);
        if (instance.getUpdatedAt() == null) instance.setUpdatedAt(now);
        if (instance.getStartedAt() == null) instance.setStartedAt(now);
        if (instance.getLastActivityAt() == null) instance.setLastActivityAt(now);
        if (instance.getVersion() == null) instance.setVersion(0L);

        instance.setId(crudExecutor.create(instance, INSERT_METADATA));
        return instance;
    }

    @Override
    public int update(WorkflowInstance instance) {
        Instant now = Instant.now();
        instance.setUpdatedAt(now);
        instance.setLastActivityAt(now);
        int updated;
        try {
            updated = crudExecutor.update(instance, UPDATE_METADATA, true);
        } catch (DataAccessOptimisticLockException ex) {
            throw new WorkflowConcurrencyException("Concurrent modification detected for workflow instance ID: " + instance.getId());
        }
        instance.setVersion(instance.getVersion() + 1);
        return updated;
    }

    @Override
    public Optional<WorkflowInstance> findById(Long id) {
        return crudExecutor.findById(id, INSERT_METADATA);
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
        FilterGroup.Builder filters = FilterGroup.all();
        if (request.getWorkflowCode() != null && !request.getWorkflowCode().isBlank()) {
            filters.add(FilterCriteria.eq("workflow_code", request.getWorkflowCode().trim()));
        }
        if (request.getBusinessType() != null && !request.getBusinessType().isBlank()) {
            filters.add(FilterCriteria.eq("business_type", request.getBusinessType().trim()));
        }
        if (request.getCurrentState() != null && !request.getCurrentState().isBlank()) {
            filters.add(FilterCriteria.eq("current_state", request.getCurrentState().trim()));
        }
        if (request.getStatusCode() != null && !request.getStatusCode().isBlank()) {
            filters.add(FilterCriteria.eq("status_code", request.getStatusCode().trim()));
        }
        if (request.getActiveCode() != null && !request.getActiveCode().isBlank()) {
            filters.add(FilterCriteria.eq("active_code", request.getActiveCode().trim()));
        }
        if (request.getCorrelationId() != null && !request.getCorrelationId().isBlank()) {
            filters.add(FilterCriteria.eq("correlation_id", request.getCorrelationId().trim()));
        }
        if (request.getBusinessReferenceId() != null && !request.getBusinessReferenceId().isBlank()) {
            filters.add(FilterCriteria.likeIgnoreCase("business_reference_id", "%" + request.getBusinessReferenceId().trim() + "%"));
        }
        FilterResult filter = FILTER_ENGINE.build(filters.build(), SEARCH_FIELDS);

        String sql = "SELECT * FROM workflow.workflow_instance " + filter.whereClause() + " ORDER BY id DESC";
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        return paginationExecutor.paginate(sql, pageRequest, filter.parameters(), ROW_MAPPER);
    }

    @Override
    public long countTotal() {
        return jdbcQueryExecutor.queryForObject("SELECT COUNT(*) FROM workflow.workflow_instance", (rs, rowNum) -> rs.getLong(1));
    }

    @Override
    public List<DailyRunCount> getDailyRuns() {
        String sql = """
                SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
                       (SELECT COUNT(*) FROM workflow.workflow_instance i
                         WHERE i.started_at >= d.day AND i.started_at < d.day + INTERVAL '1 day') AS started,
                       (SELECT COUNT(*) FROM workflow.workflow_instance i
                         WHERE i.completed_at >= d.day AND i.completed_at < d.day + INTERVAL '1 day'
                           AND i.status_code = 'COMPLETED') AS completed
                  FROM generate_series((CURRENT_DATE - 29)::timestamp, CURRENT_DATE::timestamp, INTERVAL '1 day') AS d(day)
                 ORDER BY d.day
                """;
        return jdbcQueryExecutor.queryForList(sql,
                (rs, rowNum) -> new DailyRunCount(rs.getString("day"), rs.getLong("started"), rs.getLong("completed")));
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
