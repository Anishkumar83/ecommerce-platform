package com.ecommerce.platform.workflow.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.workflow.domain.WorkflowInstanceData;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class WorkflowInstanceDataRepositoryImpl implements WorkflowInstanceDataRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;

    public static final RowMapper<WorkflowInstanceData> ROW_MAPPER = (rs, rowNum) -> {
        WorkflowInstanceData d = new WorkflowInstanceData();
        d.setId(rs.getLong("id"));
        d.setReferenceId(rs.getString("reference_id"));
        d.setWorkflowInstanceId(rs.getLong("workflow_instance_id"));
        d.setStateCode(rs.getString("state_code"));
        d.setDataJson(rs.getString("data_json"));
        d.setVersion(rs.getLong("version"));
        d.setCreatedBy(rs.getString("created_by"));
        Timestamp ca = rs.getTimestamp("created_at");
        d.setCreatedAt(ca != null ? ca.toInstant() : null);
        d.setUpdatedBy(rs.getString("updated_by"));
        Timestamp ua = rs.getTimestamp("updated_at");
        d.setUpdatedAt(ua != null ? ua.toInstant() : null);
        return d;
    };

    @Override
    public WorkflowInstanceData upsert(WorkflowInstanceData data) {
        String sql = "INSERT INTO workflow.workflow_instance_data (reference_id, workflow_instance_id, " +
                "state_code, data_json, version, created_by, created_at, updated_by, updated_at) " +
                "VALUES (?, ?, ?, ?::jsonb, ?, ?, ?, ?, ?) " +
                "ON CONFLICT (workflow_instance_id, state_code) DO UPDATE SET " +
                "data_json = EXCLUDED.data_json, " +
                "version = workflow.workflow_instance_data.version + 1, " +
                "updated_by = EXCLUDED.updated_by, " +
                "updated_at = EXCLUDED.updated_at " +
                "RETURNING id";

        Instant now = Instant.now();
        if (data.getCreatedAt() == null) data.setCreatedAt(now);
        if (data.getUpdatedAt() == null) data.setUpdatedAt(now);
        if (data.getVersion() == null) data.setVersion(0L);

        Long id = jdbcQueryExecutor.queryForObject(
                sql,
                (rs, rowNum) -> rs.getLong(1),
                data.getReferenceId(),
                data.getWorkflowInstanceId(),
                data.getStateCode(),
                data.getDataJson(),
                data.getVersion(),
                data.getCreatedBy(),
                Timestamp.from(data.getCreatedAt()),
                data.getUpdatedBy(),
                Timestamp.from(data.getUpdatedAt())
        );
        data.setId(id);
        return data;
    }

    @Override
    public Optional<WorkflowInstanceData> findById(Long id) {
        String sql = "SELECT * FROM workflow.workflow_instance_data WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<WorkflowInstanceData> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM workflow.workflow_instance_data WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<WorkflowInstanceData> findByInstanceIdAndStateCode(Long workflowInstanceId, String stateCode) {
        String sql = "SELECT * FROM workflow.workflow_instance_data WHERE workflow_instance_id = ? AND state_code = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, workflowInstanceId, stateCode);
    }

    @Override
    public List<WorkflowInstanceData> findAllByInstanceId(Long workflowInstanceId) {
        String sql = "SELECT * FROM workflow.workflow_instance_data WHERE workflow_instance_id = ? ORDER BY id ASC";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, workflowInstanceId);
    }
}
