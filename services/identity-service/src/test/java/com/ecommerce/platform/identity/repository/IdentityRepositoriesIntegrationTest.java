package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.identity.AbstractIntegrationTest;
import com.ecommerce.platform.identity.domain.IamAuthAudit;
import com.ecommerce.platform.identity.domain.IamLoginAttempt;
import com.ecommerce.platform.identity.domain.IamPasswordHistory;
import com.ecommerce.platform.identity.domain.IamPasswordReset;
import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.domain.IamRefreshToken;
import com.ecommerce.platform.identity.domain.IamRole;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.domain.IamUserSession;
import com.ecommerce.platform.identity.exception.OptimisticLockException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

/** Exercises every identity repository's real SQL against PostgreSQL; each test rolls back. */
@SpringBootTest
@Transactional
class IdentityRepositoriesIntegrationTest extends AbstractIntegrationTest {

    private static final PageRequest PAGE = PageRequest.of(0, 10);

    @Autowired private UserRepository users;
    @Autowired private RoleRepository roles;
    @Autowired private PermissionRepository permissions;
    @Autowired private RefreshTokenRepository refreshTokens;
    @Autowired private LoginAttemptRepository loginAttempts;
    @Autowired private AuthAuditRepository audits;
    @Autowired private PasswordHistoryRepository passwordHistory;
    @Autowired private PasswordResetRepository passwordResets;
    @Autowired private UserSessionRepository sessions;
    @Autowired private com.ecommerce.platform.identity.service.DashboardService dashboard;

    private static String unique(String prefix) {
        return prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }

    private IamUser newUser() {
        String name = unique("ItUser");
        return users.save(IamUser.builder().referenceId(unique("USR")).username(name)
                .email(name + "@example.com").passwordHash("hash-1").build());
    }

    private static Instant inOneHour() {
        return Instant.now().plus(1, ChronoUnit.HOURS);
    }

    @Test
    void dailyActivitySplitsGoodAndFailedSignIns() {
        var before = dashboard.getStats().getDailyActivity().getLast();
        loginAttempts.save(IamLoginAttempt.builder().referenceId(unique("LAT")).username("someone").attemptType("PASSWORD").success(true).attemptedAt(Instant.now()).createdAt(Instant.now()).build());
        loginAttempts.save(IamLoginAttempt.builder().referenceId(unique("LAT")).username("someone").attemptType("PASSWORD").success(false).attemptedAt(Instant.now()).createdAt(Instant.now()).build());
        var days = dashboard.getStats().getDailyActivity();
        assertEquals(30, days.size());
        assertEquals(before.signIns() + 1, days.getLast().signIns());
        assertEquals(before.failedSignIns() + 1, days.getLast().failedSignIns());
    }

    @Test
    void userRoundTripAndVersionConflict() {
        IamUser saved = newUser();
        IamUser stale = users.findById(saved.getId()).orElseThrow();
        assertEquals("ACTIVE", stale.getStatusCode());
        assertEquals(0L, stale.getVersion());

        saved.setStatusCode("LOCKED");
        assertEquals(1, users.update(saved));
        assertEquals(1L, saved.getVersion());
        IamUser reloaded = users.findByReferenceId(saved.getReferenceId()).orElseThrow();
        assertEquals("LOCKED", reloaded.getStatusCode());
        assertEquals(1L, reloaded.getVersion());

        assertThrows(OptimisticLockException.class, () -> users.update(stale));
    }

    @Test
    void userUpdateNeverRestoresStaleCredentials() {
        IamUser loadedEarlier = users.findById(newUser().getId()).orElseThrow();
        users.updatePassword(loadedEarlier.getId(), "hash-2");
        users.incrementFailedLogin(loadedEarlier.getId(), null);

        users.update(loadedEarlier);

        IamUser reloaded = users.findById(loadedEarlier.getId()).orElseThrow();
        assertEquals("hash-2", reloaded.getPasswordHash());
        assertEquals(1, reloaded.getFailedLoginCount());
    }

    @Test
    void userSearchIsCaseInsensitiveAndCombinesFilters() {
        IamUser user = newUser();
        String term = user.getUsername().toUpperCase();
        assertEquals(1, users.findAll(PAGE, term, "ACTIVE", "ACTV", null).getTotalElements());
        assertEquals(0, users.findAll(PAGE, term, "LOCKED", null, null).getTotalElements());
        assertTrue(users.findAll(PAGE, null, null, null, null).getTotalElements() >= 1);
    }

    @Test
    void deactivatedCodesAreAcceptedInBothSpellings() {
        IamUser user = newUser();
        user.setActiveCode("INACTV");
        users.update(user);
        user.setActiveCode("INAC");
        users.update(user);
        assertEquals("INAC", users.findById(user.getId()).orElseThrow().getActiveCode());
    }

    @Test
    void rolesAndPermissionsRoundTripAssignAndConflict() {
        IamUser user = newUser();
        IamRole role = roles.save(IamRole.builder().referenceId(unique("ROL")).roleCode(unique("IT_ROLE_")).roleName("It role").build());
        IamPermission perm = permissions.save(IamPermission.builder().referenceId(unique("PRM")).permissionCode(unique("IT_PERM_"))
                .permissionName("It permission").resourceCode("IT").operationCode("READ").build());
        IamRole staleRole = roles.findById(role.getId()).orElseThrow();
        IamPermission stalePerm = permissions.findById(perm.getId()).orElseThrow();

        role.setRoleName("Renamed role");
        roles.update(role);
        perm.setPermissionName("Renamed permission");
        permissions.update(perm);
        assertEquals("Renamed role", roles.findByCode(role.getRoleCode()).orElseThrow().getRoleName());
        assertEquals("Renamed permission", permissions.findByCode(perm.getPermissionCode()).orElseThrow().getPermissionName());
        assertThrows(OptimisticLockException.class, () -> roles.update(staleRole));
        assertThrows(OptimisticLockException.class, () -> permissions.update(stalePerm));

        roles.assignRoleToUser(user.getId(), role.getId(), "IT");
        permissions.assignPermissionToRole(role.getId(), perm.getId());
        assertEquals(1, permissions.findPermissionsByUserReferenceId(user.getReferenceId()).size());
        assertEquals(1, roles.findAll(PAGE, role.getRoleCode().toLowerCase(), "ACTV").getTotalElements());
        assertEquals(1, permissions.findAll(PAGE, perm.getPermissionCode().toLowerCase(), null).getTotalElements());

        permissions.revokePermissionFromRole(role.getId(), perm.getId());
        roles.revokeRoleFromUser(user.getId(), role.getId());
        assertFalse(roles.isRoleAssignedToUser(user.getId(), role.getId()));
    }

    @Test
    void refreshTokensAndSessionsAreRevoked() {
        IamUser user = newUser();
        IamRefreshToken token = refreshTokens.save(IamRefreshToken.builder().referenceId(unique("RTK")).userId(user.getId())
                .tokenHash(unique("hash")).ipAddress("10.0.0.1").expiresAt(inOneHour()).build());
        assertEquals(1, refreshTokens.findActiveTokensByUserId(user.getId()).size());
        refreshTokens.revokeAllUserTokens(user.getId());
        assertEquals("REVOKED", refreshTokens.findByTokenHash(token.getTokenHash()).orElseThrow().getStatusCode());

        IamUserSession session = sessions.save(IamUserSession.builder().referenceId(unique("SES")).userId(user.getId())
                .refreshTokenReferenceId(token.getReferenceId()).ipAddress("10.0.0.1").expiresAt(inOneHour()).build());
        assertEquals(1, sessions.findByUserReferenceId(user.getReferenceId(), PAGE, true).getTotalElements());
        sessions.revokeSession(session.getReferenceId());
        assertEquals(0, sessions.findByUserId(user.getId(), PAGE, true).getTotalElements());
    }

    @Test
    void passwordHistoryAndResetTokens() {
        IamUser user = newUser();
        passwordHistory.save(IamPasswordHistory.builder().userId(user.getId()).passwordHash("old").build());
        assertEquals("old", passwordHistory.findRecentByUserId(user.getId(), 5).get(0).getPasswordHash());

        IamPasswordReset reset = passwordResets.save(IamPasswordReset.builder().referenceId(unique("PRS")).userId(user.getId())
                .tokenHash(unique("reset")).expiresAt(inOneHour()).build());
        passwordResets.markAsUsed(reset.getTokenHash());
        assertEquals("USED", passwordResets.findByTokenHash(reset.getTokenHash()).orElseThrow().getStatusCode());
    }

    @Test
    void auditAndLoginAttemptsPersistInetAndJson() {
        IamUser user = newUser();
        audits.save(IamAuthAudit.builder().referenceId(unique("AUD")).userId(user.getId()).eventCode("IT_EVENT").resultCode("SUCCESS")
                .source(user.getReferenceId()).ipAddress("127.0.0.1").metadataJson("{\"k\":1}").build());
        assertEquals(1, audits.search(user.getReferenceId(), "IT_EVENT", PAGE).getTotalElements());

        loginAttempts.save(IamLoginAttempt.builder().referenceId(unique("LAT")).username(user.getUsername())
                .resultCode("FAILURE").ipAddress("127.0.0.1").build());
        assertEquals(1, loginAttempts.countRecentFailedAttempts(user.getUsername(), Instant.now().minusSeconds(60)));
    }
}
