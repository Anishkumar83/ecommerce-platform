package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.data.filter.FieldWhitelist;
import com.ecommerce.platform.data.filter.FilterCriteria;
import com.ecommerce.platform.data.filter.FilterEngine;
import com.ecommerce.platform.data.filter.FilterGroup;
import com.ecommerce.platform.data.filter.FilterResult;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionSearchRequest;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class WorkflowDefinitionRepositoryImpl implements WorkflowDefinitionRepository {

    private static final FilterEngine FILTER_ENGINE = new FilterEngine();
    private static final FieldWhitelist SEARCH_FIELDS = FieldWhitelist.of(
            "active_code", "description", "status_code", "workflow_code", "workflow_name");

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<WorkflowDefinition> ROW_MAPPER = (rs, rowNum) -> {
        WorkflowDefinition d = new WorkflowDefinition();
        d.setId(rs.getLong("id"));
        d.setReferenceId(rs.getString("reference_id"));
        d.setWorkflowCode(rs.getString("workflow_code"));
        d.setWorkflowName(rs.getString("workflow_name"));
        d.setDescription(rs.getString("description"));
        d.setVersion(rs.getLong("version"));
        d.setStatusCode(rs.getString("status_code"));
        d.setActiveCode(rs.getString("active_code"));
        d.setConfigurationJson(rs.getString("configuration_json"));
        d.setCreatedBy(rs.getString("created_by"));
        Timestamp ca = rs.getTimestamp("created_at");
        d.setCreatedAt(ca != null ? ca.toInstant() : null);
        d.setUpdatedBy(rs.getString("updated_by"));
        Timestamp ua = rs.getTimestamp("updated_at");
        d.setUpdatedAt(ua != null ? ua.toInstant() : null);
        return d;
    };

    @Override
    public WorkflowDefinition save(WorkflowDefinition def) {
        String sql = "INSERT INTO workflow.workflow_definition (reference_id, workflow_code, workflow_name, " +
                "description, version, status_code, active_code, configuration_json, created_by, created_at, updated_by, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (def.getCreatedAt() == null) def.setCreatedAt(now);
        if (def.getUpdatedAt() == null) def.setUpdatedAt(now);
        if (def.getVersion() == null) def.setVersion(1L);

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                def.getReferenceId(),
                def.getWorkflowCode(),
                def.getWorkflowName(),
                def.getDescription(),
                def.getVersion(),
                def.getStatusCode(),
                def.getActiveCode(),
                def.getConfigurationJson(),
                def.getCreatedBy(),
                Timestamp.from(def.getCreatedAt()),
                def.getUpdatedBy(),
                Timestamp.from(def.getUpdatedAt())
        );
        def.setId(id);
        return def;
    }

    @Override
    public int update(WorkflowDefinition def) {
        String sql = "UPDATE workflow.workflow_definition SET workflow_name = ?, description = ?, " +
                "status_code = ?, active_code = ?, configuration_json = ?::jsonb, updated_by = ?, updated_at = ? " +
                "WHERE id = ?";

        Instant now = Instant.now();
        def.setUpdatedAt(now);

        return jdbcUpdateExecutor.update(
                sql,
                def.getWorkflowName(),
                def.getDescription(),
                def.getStatusCode(),
                def.getActiveCode(),
                def.getConfigurationJson(),
                def.getUpdatedBy(),
                Timestamp.from(def.getUpdatedAt()),
                def.getId()
        );
    }

    @Override
    public Optional<WorkflowDefinition> findById(Long id) {
        String sql = "SELECT * FROM workflow.workflow_definition WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<WorkflowDefinition> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM workflow.workflow_definition WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<WorkflowDefinition> findByWorkflowCodeAndVersion(String workflowCode, Long version) {
        String sql = "SELECT * FROM workflow.workflow_definition WHERE workflow_code = ? AND version = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, workflowCode, version);
    }

    @Override
    public Optional<WorkflowDefinition> findLatestActiveByWorkflowCode(String workflowCode) {
        // A newer draft must never replace the published version for new runs.
        String sql = "SELECT * FROM workflow.workflow_definition WHERE workflow_code = ? AND active_code = 'ACTV' " +
                "ORDER BY (status_code = 'PUBLISHED') DESC, version DESC LIMIT 1";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, workflowCode);
    }

    @Override
    public Optional<Long> findMaxVersionByWorkflowCode(String workflowCode) {
        String sql = "SELECT MAX(version) FROM workflow.workflow_definition WHERE workflow_code = ?";
        Long max = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> {
            long v = rs.getLong(1);
            return rs.wasNull() ? null : v;
        }, workflowCode);
        return Optional.ofNullable(max);
    }

    @Override
    public PageResult<WorkflowDefinition> search(WorkflowDefinitionSearchRequest request) {
        FilterGroup.Builder filters = FilterGroup.all();
        if (request.getQuery() != null && !request.getQuery().isBlank()) {
            String pattern = "%" + request.getQuery().trim() + "%";
            filters.addGroup(FilterGroup.any(
                    FilterCriteria.likeIgnoreCase("workflow_code", pattern),
                    FilterCriteria.likeIgnoreCase("workflow_name", pattern),
                    FilterCriteria.likeIgnoreCase("description", pattern)));
        }
        if (request.getWorkflowCode() != null && !request.getWorkflowCode().isBlank()) {
            filters.add(FilterCriteria.eq("workflow_code", request.getWorkflowCode().trim()));
        }
        if (request.getStatusCode() != null && !request.getStatusCode().isBlank()) {
            filters.add(FilterCriteria.eq("status_code", request.getStatusCode().trim()));
        }
        if (request.getActiveCode() != null && !request.getActiveCode().isBlank()) {
            filters.add(FilterCriteria.eq("active_code", request.getActiveCode().trim()));
        }
        FilterResult filter = FILTER_ENGINE.build(filters.build(), SEARCH_FIELDS);

        String sql = "SELECT * FROM workflow.workflow_definition " + filter.whereClause() + " ORDER BY id DESC";
        PageRequest pageRequest = PageRequest.of(request.getPage(), request.getSize());
        return paginationExecutor.paginate(sql, pageRequest, filter.parameters(), ROW_MAPPER);
    }

    @Override
    public long countTotal() {
        return jdbcQueryExecutor.queryForObject("SELECT COUNT(*) FROM workflow.workflow_definition", (rs, rowNum) -> rs.getLong(1));
    }

    @Override
    public long countByStatusCode(String statusCode) {
        return jdbcQueryExecutor.queryForObject(
                "SELECT COUNT(*) FROM workflow.workflow_definition WHERE status_code = ?",
                (rs, rowNum) -> rs.getLong(1),
                statusCode
        );
    }

    @Override
    public long countByActiveCode(String activeCode) {
        return jdbcQueryExecutor.queryForObject(
                "SELECT COUNT(*) FROM workflow.workflow_definition WHERE active_code = ?",
                (rs, rowNum) -> rs.getLong(1),
                activeCode
        );
    }

    @Override
    public List<WorkflowDefinition> findVersionsByWorkflowCode(String workflowCode) {
        String sql = "SELECT * FROM workflow.workflow_definition WHERE workflow_code = ? ORDER BY version DESC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, workflowCode);
    }

    @Override
    public Optional<WorkflowDefinition> findDraftByWorkflowCode(String workflowCode) {
        String sql = "SELECT * FROM workflow.workflow_definition WHERE workflow_code = ? AND status_code IN ('DRAFT', 'VALIDATED') ORDER BY version DESC LIMIT 1";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, workflowCode);
    }
}
