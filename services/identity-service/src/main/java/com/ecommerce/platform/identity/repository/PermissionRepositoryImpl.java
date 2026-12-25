package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.exception.OptimisticLockException;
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
public class PermissionRepositoryImpl implements PermissionRepository {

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

    @Override
    public IamPermission save(IamPermission permission) {
        String sql = "INSERT INTO identity.iam_permission (reference_id, permission_code, permission_name, description, " +
                "resource_code, operation_code, status_code, active_code, version, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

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

        Long id = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1),
                permission.getReferenceId(),
                permission.getPermissionCode(),
                permission.getPermissionName(),
                permission.getDescription(),
                permission.getResourceCode(),
                permission.getOperationCode(),
                permission.getStatusCode(),
                permission.getActiveCode() != null ? permission.getActiveCode() : "ACTV",
                permission.getVersion(),
                Timestamp.from(permission.getCreatedAt()),
                Timestamp.from(permission.getUpdatedAt())
        );

        permission.setId(id);
        return permission;
    }

    @Override
    public int update(IamPermission permission) {
        String sql = "UPDATE identity.iam_permission SET permission_name = ?, description = ?, status_code = ?, active_code = ?, " +
                "version = version + 1, updated_at = ? WHERE id = ? AND version = ?";

        Instant now = Instant.now();
        int updated = jdbcUpdateExecutor.update(sql,
                permission.getPermissionName(),
                permission.getDescription(),
                permission.getStatusCode() != null ? permission.getStatusCode() : "ACTIVE",
                permission.getActiveCode(),
                Timestamp.from(now),
                permission.getId(),
                permission.getVersion()
        );

        if (updated == 0) {
            throw new OptimisticLockException("Concurrent modification detected for permission ID: " + permission.getId());
        }

        permission.setVersion(permission.getVersion() + 1);
        permission.setUpdatedAt(now);
        return updated;
    }

    @Override
    public Optional<IamPermission> findById(Long id) {
        String sql = "SELECT * FROM identity.iam_permission WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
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
        StringBuilder sql = new StringBuilder("SELECT id, reference_id, permission_code, permission_name, description, " +
                "resource_code, operation_code, status_code, active_code, version, created_at, updated_at " +
                "FROM identity.iam_permission WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (search != null && !search.isBlank()) {
            sql.append(" AND (LOWER(permission_code) LIKE ? OR LOWER(permission_name) LIKE ? OR LOWER(resource_code) LIKE ?)");
            String pattern = "%" + search.toLowerCase().trim() + "%";
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
        }
        if (active != null && !active.isBlank()) {
            sql.append(" AND active_code = ?");
            params.add(active.trim());
        }

        return paginationExecutor.paginate(sql.toString(), pageRequest, ROW_MAPPER, params.toArray());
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
