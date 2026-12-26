package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.exception.DataAccessOptimisticLockException;
import com.ecommerce.platform.data.filter.FieldWhitelist;
import com.ecommerce.platform.data.filter.FilterCriteria;
import com.ecommerce.platform.data.filter.FilterEngine;
import com.ecommerce.platform.data.filter.FilterGroup;
import com.ecommerce.platform.data.filter.FilterResult;
import com.ecommerce.platform.data.jdbc.crud.CrudExecutor;
import com.ecommerce.platform.data.jdbc.crud.TableMetadata;
import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.data.support.Timestamps;
import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.exception.OptimisticLockException;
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
public class PermissionRepositoryImpl implements PermissionRepository {

    private static final FilterEngine FILTER_ENGINE = new FilterEngine();
    private static final FieldWhitelist SEARCH_FIELDS = FieldWhitelist.of(
            "active_code", "permission_code", "permission_name", "resource_code");

    private CrudExecutor<IamPermission, Long> crudExecutor;
    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<IamPermission> ROW_MAPPER = (rs, rowNum) -> {
        IamPermission p = new IamPermission();
        p.setId(rs.getLong("id"));
        p.setReferenceId(rs.getString("reference_id"));
        p.setPermissionCode(rs.getString("permission_code"));
        p.setPermissionName(rs.getString("permission_name"));
        p.setDescription(rs.getString("description"));
        p.setResourceCode(rs.getString("resource_code"));
        p.setOperationCode(rs.getString("operation_code"));
        p.setStatusCode(rs.getString("status_code"));
        p.setActiveCode(rs.getString("active_code"));
        p.setVersion(rs.getLong("version"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        p.setCreatedAt(createdAt != null ? createdAt.toInstant() : null);
        Timestamp updatedAt = rs.getTimestamp("updated_at");
        p.setUpdatedAt(updatedAt != null ? updatedAt.toInstant() : null);
        return p;
    };

    private static final TableMetadata<IamPermission, Long> INSERT_METADATA = TableMetadata.<IamPermission, Long>builder()
            .tableName("identity.iam_permission")
            .idExtractor(IamPermission::getId)
            .versionColumnName("version")
            .versionExtractor(IamPermission::getVersion)
            .columnExtractor(PermissionRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    // Only caller-editable columns: anything else on a possibly stale entity must not be written back.
    private static final TableMetadata<IamPermission, Long> UPDATE_METADATA = TableMetadata.<IamPermission, Long>builder()
            .tableName("identity.iam_permission")
            .idExtractor(IamPermission::getId)
            .versionColumnName("version")
            .versionExtractor(IamPermission::getVersion)
            .columnExtractor(PermissionRepositoryImpl::updateColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(IamPermission permission) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", permission.getReferenceId());
        columns.put("permission_code", permission.getPermissionCode());
        columns.put("permission_name", permission.getPermissionName());
        columns.put("description", permission.getDescription());
        columns.put("resource_code", permission.getResourceCode());
        columns.put("operation_code", permission.getOperationCode());
        columns.put("status_code", permission.getStatusCode() != null ? permission.getStatusCode() : "ACTIVE");
        columns.put("active_code", permission.getActiveCode() != null ? permission.getActiveCode() : "ACTV");
        columns.put("version", permission.getVersion());
        columns.put("created_at", Timestamps.toTimestamp(permission.getCreatedAt()));
        columns.put("updated_at", Timestamps.toTimestamp(permission.getUpdatedAt()));
        return columns;
    }

    private static Map<String, Object> updateColumns(IamPermission permission) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("permission_name", permission.getPermissionName());
        columns.put("description", permission.getDescription());
        columns.put("status_code", permission.getStatusCode() != null ? permission.getStatusCode() : "ACTIVE");
        columns.put("active_code", permission.getActiveCode() != null ? permission.getActiveCode() : "ACTV");
        columns.put("updated_at", Timestamps.toTimestamp(permission.getUpdatedAt()));
        return columns;
    }

    @Override
    public IamPermission save(IamPermission permission) {
        Instant now = Instant.now();
        if (permission.getCreatedAt() == null) {
            permission.setCreatedAt(now);
        }
        if (permission.getUpdatedAt() == null) {
            permission.setUpdatedAt(now);
        }
        if (permission.getVersion() == null) {
            permission.setVersion(0L);
        }
        if (permission.getStatusCode() == null) {
            permission.setStatusCode("ACTIVE");
        }

        permission.setId(crudExecutor.create(permission, INSERT_METADATA));
        return permission;
    }

    @Override
    public int update(IamPermission permission) {
        Instant now = Instant.now();
        permission.setUpdatedAt(now);
        int updated;
        try {
            updated = crudExecutor.update(permission, UPDATE_METADATA, true);
        } catch (DataAccessOptimisticLockException ex) {
            throw new OptimisticLockException("Concurrent modification detected for permission ID: " + permission.getId());
        }
        permission.setVersion(permission.getVersion() + 1);
        return updated;
    }

    @Override
    public Optional<IamPermission> findById(Long id) {
        return crudExecutor.findById(id, INSERT_METADATA);
    }

    @Override
    public Optional<IamPermission> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM identity.iam_permission WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<IamPermission> findByCode(String code) {
        String sql = "SELECT * FROM identity.iam_permission WHERE permission_code = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, code);
    }

    @Override
    public boolean existsByCode(String code) {
        String sql = "SELECT COUNT(*) FROM identity.iam_permission WHERE permission_code = ?";
        Long count = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1), code);
        return count != null && count > 0;
    }

    @Override
    public PageResult<IamPermission> findAll(PageRequest pageRequest, String search, String active) {
        FilterGroup.Builder filters = FilterGroup.all();
        if (search != null && !search.isBlank()) {
            String pattern = "%" + search.trim() + "%";
            filters.addGroup(FilterGroup.any(
                    FilterCriteria.likeIgnoreCase("permission_code", pattern),
                    FilterCriteria.likeIgnoreCase("permission_name", pattern),
                    FilterCriteria.likeIgnoreCase("resource_code", pattern)));
        }
        if (active != null && !active.isBlank()) {
            filters.add(FilterCriteria.eq("active_code", active.trim()));
        }
        FilterResult filter = FILTER_ENGINE.build(filters.build(), SEARCH_FIELDS);

        String sql = "SELECT * FROM identity.iam_permission " + filter.whereClause() + " ORDER BY id";
        return paginationExecutor.paginate(sql, pageRequest, filter.parameters(), ROW_MAPPER);
    }

    @Override
    public List<IamPermission> findPermissionsByRoleId(Long roleId) {
        String sql = "SELECT p.* FROM identity.iam_permission p " +
                "INNER JOIN identity.iam_role_permission rp ON p.id = rp.permission_id " +
                "WHERE rp.role_id = ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, roleId);
    }

    @Override
    public List<IamPermission> findPermissionsByRoleReferenceId(String roleReferenceId) {
        String sql = "SELECT p.* FROM identity.iam_permission p " +
                "INNER JOIN identity.iam_role_permission rp ON p.id = rp.permission_id " +
                "INNER JOIN identity.iam_role r ON rp.role_id = r.id " +
                "WHERE r.reference_id = ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, roleReferenceId);
    }

    @Override
    public List<IamPermission> findPermissionsByUserId(Long userId) {
        String sql = "SELECT DISTINCT p.* FROM identity.iam_permission p " +
                "INNER JOIN identity.iam_role_permission rp ON p.id = rp.permission_id " +
                "INNER JOIN identity.iam_user_role ur ON rp.role_id = ur.role_id " +
                "WHERE ur.user_id = ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userId);
    }

    @Override
    public List<IamPermission> findPermissionsByUserReferenceId(String userReferenceId) {
        String sql = "SELECT DISTINCT p.* FROM identity.iam_permission p " +
                "INNER JOIN identity.iam_role_permission rp ON p.id = rp.permission_id " +
                "INNER JOIN identity.iam_user_role ur ON rp.role_id = ur.role_id " +
                "INNER JOIN identity.iam_user u ON ur.user_id = u.id " +
                "WHERE u.reference_id = ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userReferenceId);
    }

    @Override
    public void assignPermissionToRole(Long roleId, Long permissionId) {
        String refId = "RP" + System.currentTimeMillis() + String.format("%06d", (int)(Math.random() * 1000000));
        String sql = "INSERT INTO identity.iam_role_permission (reference_id, role_id, permission_id, active_code, version, created_at, updated_at) " +
                "VALUES (?, ?, ?, 'ACTV', 0, ?, ?) ON CONFLICT (role_id, permission_id) DO NOTHING";
        Timestamp now = Timestamp.from(Instant.now());
        jdbcUpdateExecutor.update(sql, refId, roleId, permissionId, now, now);
    }

    @Override
    public void revokePermissionFromRole(Long roleId, Long permissionId) {
        String sql = "DELETE FROM identity.iam_role_permission WHERE role_id = ? AND permission_id = ?";
        jdbcUpdateExecutor.update(sql, roleId, permissionId);
    }

    @Override
    public boolean isPermissionAssignedToRole(Long roleId, Long permissionId) {
        String sql = "SELECT COUNT(*) FROM identity.iam_role_permission WHERE role_id = ? AND permission_id = ?";
        Long count = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1), roleId, permissionId);
        return count != null && count > 0;
    }
}
