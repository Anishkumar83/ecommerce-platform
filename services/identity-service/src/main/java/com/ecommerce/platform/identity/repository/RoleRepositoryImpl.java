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
import com.ecommerce.platform.identity.domain.IamRole;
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
public class RoleRepositoryImpl implements RoleRepository {

    private static final FilterEngine FILTER_ENGINE = new FilterEngine();
    private static final FieldWhitelist SEARCH_FIELDS = FieldWhitelist.of(
            "active_code", "role_code", "role_name");

    private CrudExecutor<IamRole, Long> crudExecutor;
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

    private static final TableMetadata<IamRole, Long> INSERT_METADATA = TableMetadata.<IamRole, Long>builder()
            .tableName("identity.iam_role")
            .idExtractor(IamRole::getId)
            .versionColumnName("version")
            .versionExtractor(IamRole::getVersion)
            .columnExtractor(RoleRepositoryImpl::insertColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    // Only caller-editable columns: anything else on a possibly stale entity must not be written back.
    private static final TableMetadata<IamRole, Long> UPDATE_METADATA = TableMetadata.<IamRole, Long>builder()
            .tableName("identity.iam_role")
            .idExtractor(IamRole::getId)
            .versionColumnName("version")
            .versionExtractor(IamRole::getVersion)
            .columnExtractor(RoleRepositoryImpl::updateColumns)
            .rowMapper(ROW_MAPPER)
            .build();

    private static Map<String, Object> insertColumns(IamRole role) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("reference_id", role.getReferenceId());
        columns.put("role_code", role.getRoleCode());
        columns.put("role_name", role.getRoleName());
        columns.put("description", role.getDescription());
        columns.put("status_code", role.getStatusCode() != null ? role.getStatusCode() : "ACTIVE");
        columns.put("active_code", role.getActiveCode() != null ? role.getActiveCode() : "ACTV");
        columns.put("version", role.getVersion());
        columns.put("created_at", Timestamps.toTimestamp(role.getCreatedAt()));
        columns.put("updated_at", Timestamps.toTimestamp(role.getUpdatedAt()));
        return columns;
    }

    private static Map<String, Object> updateColumns(IamRole role) {
        Map<String, Object> columns = new HashMap<>();
        columns.put("role_name", role.getRoleName());
        columns.put("description", role.getDescription());
        columns.put("status_code", role.getStatusCode() != null ? role.getStatusCode() : "ACTIVE");
        columns.put("active_code", role.getActiveCode() != null ? role.getActiveCode() : "ACTV");
        columns.put("updated_at", Timestamps.toTimestamp(role.getUpdatedAt()));
        return columns;
    }

    @Override
    public IamRole save(IamRole role) {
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

        role.setId(crudExecutor.create(role, INSERT_METADATA));
        return role;
    }

    @Override
    public int update(IamRole role) {
        Instant now = Instant.now();
        role.setUpdatedAt(now);
        int updated;
        try {
            updated = crudExecutor.update(role, UPDATE_METADATA, true);
        } catch (DataAccessOptimisticLockException ex) {
            throw new OptimisticLockException("Concurrent modification detected for role ID: " + role.getId());
        }
        role.setVersion(role.getVersion() + 1);
        return updated;
    }

    @Override
    public Optional<IamRole> findById(Long id) {
        return crudExecutor.findById(id, INSERT_METADATA);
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
        FilterGroup.Builder filters = FilterGroup.all();
        if (search != null && !search.isBlank()) {
            String pattern = "%" + search.trim() + "%";
            filters.addGroup(FilterGroup.any(
                    FilterCriteria.likeIgnoreCase("role_code", pattern),
                    FilterCriteria.likeIgnoreCase("role_name", pattern)));
        }
        if (active != null && !active.isBlank()) {
            filters.add(FilterCriteria.eq("active_code", active.trim()));
        }
        FilterResult filter = FILTER_ENGINE.build(filters.build(), SEARCH_FIELDS);

        String sql = "SELECT * FROM identity.iam_role " + filter.whereClause() + " ORDER BY id";
        return paginationExecutor.paginate(sql, pageRequest, filter.parameters(), ROW_MAPPER);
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
