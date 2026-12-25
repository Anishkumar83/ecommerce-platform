package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.jdbc.query.JdbcQueryExecutor;
import com.ecommerce.platform.data.jdbc.update.JdbcUpdateExecutor;
import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.data.pagination.PaginationExecutor;
import com.ecommerce.platform.identity.domain.IamRole;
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
public class RoleRepositoryImpl implements RoleRepository {

    private JdbcQueryExecutor jdbcQueryExecutor;
    private JdbcUpdateExecutor jdbcUpdateExecutor;
    private PaginationExecutor paginationExecutor;

    public static final RowMapper<IamRole> ROW_MAPPER = (rs, rowNum) -> {
        IamRole r = new IamRole();
        r.setId(rs.getLong("id"));
        r.setReferenceId(rs.getString("reference_id"));
        r.setRoleCode(rs.getString("role_code"));
        r.setRoleName(rs.getString("role_name"));
        r.setDescription(rs.getString("description"));
        r.setStatusCode(rs.getString("status_code"));
        r.setActiveCode(rs.getString("active_code"));
        r.setVersion(rs.getLong("version"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        r.setCreatedAt(createdAt != null ? createdAt.toInstant() : null);
        Timestamp updatedAt = rs.getTimestamp("updated_at");
        r.setUpdatedAt(updatedAt != null ? updatedAt.toInstant() : null);
        return r;
    };

    @Override
    public IamRole save(IamRole role) {
        String sql = "INSERT INTO identity.iam_role (reference_id, role_code, role_name, description, status_code, active_code, version, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id";

        Instant now = Instant.now();
        if (role.getCreatedAt() == null) {
            role.setCreatedAt(now);
        }
        if (role.getUpdatedAt() == null) {
            role.setUpdatedAt(now);
        }
        if (role.getVersion() == null) {
            role.setVersion(0L);
        }
        if (role.getStatusCode() == null) {
            role.setStatusCode("ACTIVE");
        }

        Long id = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1),
                role.getReferenceId(),
                role.getRoleCode(),
                role.getRoleName(),
                role.getDescription(),
                role.getStatusCode(),
                role.getActiveCode() != null ? role.getActiveCode() : "ACTV",
                role.getVersion(),
                Timestamp.from(role.getCreatedAt()),
                Timestamp.from(role.getUpdatedAt())
        );

        role.setId(id);
        return role;
    }

    @Override
    public int update(IamRole role) {
        String sql = "UPDATE identity.iam_role SET role_name = ?, description = ?, status_code = ?, active_code = ?, " +
                "version = version + 1, updated_at = ? WHERE id = ? AND version = ?";

        Instant now = Instant.now();
        int updated = jdbcUpdateExecutor.update(sql,
                role.getRoleName(),
                role.getDescription(),
                role.getStatusCode() != null ? role.getStatusCode() : "ACTIVE",
                role.getActiveCode(),
                Timestamp.from(now),
                role.getId(),
                role.getVersion()
        );

        if (updated == 0) {
            throw new OptimisticLockException("Concurrent modification detected for role ID: " + role.getId());
        }

        role.setVersion(role.getVersion() + 1);
        role.setUpdatedAt(now);
        return updated;
    }

    @Override
    public Optional<IamRole> findById(Long id) {
        String sql = "SELECT * FROM identity.iam_role WHERE id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, id);
    }

    @Override
    public Optional<IamRole> findByReferenceId(String referenceId) {
        String sql = "SELECT * FROM identity.iam_role WHERE reference_id = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, referenceId);
    }

    @Override
    public Optional<IamRole> findByCode(String code) {
        String sql = "SELECT * FROM identity.iam_role WHERE role_code = ?";
        return jdbcQueryExecutor.queryForOptional(sql, ROW_MAPPER, code);
    }

    @Override
    public boolean existsByCode(String code) {
        String sql = "SELECT COUNT(*) FROM identity.iam_role WHERE role_code = ?";
        Long count = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1), code);
        return count != null && count > 0;
    }

    @Override
    public PageResult<IamRole> findAll(PageRequest pageRequest, String search, String active) {
        StringBuilder sql = new StringBuilder("SELECT id, reference_id, role_code, role_name, description, status_code, active_code, " +
                "version, created_at, updated_at FROM identity.iam_role WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (search != null && !search.isBlank()) {
            sql.append(" AND (LOWER(role_code) LIKE ? OR LOWER(role_name) LIKE ?)");
            String pattern = "%" + search.toLowerCase().trim() + "%";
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
    public List<IamRole> findRolesByUserId(Long userId) {
        String sql = "SELECT r.* FROM identity.iam_role r " +
                "INNER JOIN identity.iam_user_role ur ON r.id = ur.role_id " +
                "WHERE ur.user_id = ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userId);
    }

    @Override
    public List<IamRole> findRolesByUserReferenceId(String userReferenceId) {
        String sql = "SELECT r.* FROM identity.iam_role r " +
                "INNER JOIN identity.iam_user_role ur ON r.id = ur.role_id " +
                "INNER JOIN identity.iam_user u ON ur.user_id = u.id " +
                "WHERE u.reference_id = ?";
        return jdbcQueryExecutor.queryForList(sql, ROW_MAPPER, userReferenceId);
    }

    @Override
    public void assignRoleToUser(Long userId, Long roleId, String assignedBy) {
        String refId = "UR" + System.currentTimeMillis() + String.format("%06d", (int)(Math.random() * 1000000));
        String sql = "INSERT INTO identity.iam_user_role (reference_id, user_id, role_id, active_code, version, created_at, updated_at) " +
                "VALUES (?, ?, ?, 'ACTV', 0, ?, ?) ON CONFLICT (user_id, role_id) DO NOTHING";
        Timestamp now = Timestamp.from(Instant.now());
        jdbcUpdateExecutor.update(sql, refId, userId, roleId, now, now);
    }

    @Override
    public void revokeRoleFromUser(Long userId, Long roleId) {
        String sql = "DELETE FROM identity.iam_user_role WHERE user_id = ? AND role_id = ?";
        jdbcUpdateExecutor.update(sql, userId, roleId);
    }

    @Override
    public boolean isRoleAssignedToUser(Long userId, Long roleId) {
        String sql = "SELECT COUNT(*) FROM identity.iam_user_role WHERE user_id = ? AND role_id = ?";
        Long count = jdbcQueryExecutor.queryForObject(sql, (rs, rowNum) -> rs.getLong(1), userId, roleId);
        return count != null && count > 0;
    }
}
