package com.ecommerce.platform.identity.seed;

import com.ecommerce.platform.identity.constants.ReferenceIdPrefix;
import com.ecommerce.platform.identity.domain.IamPermission;
import com.ecommerce.platform.identity.domain.IamRole;
import com.ecommerce.platform.identity.domain.IamUser;
import com.ecommerce.platform.identity.repository.PermissionRepository;
import com.ecommerce.platform.identity.repository.RoleRepository;
import com.ecommerce.platform.identity.repository.UserRepository;
import com.ecommerce.platform.identity.util.ReferenceIdGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Development & Demo seed runner for IAM roles, granular permissions, and demo user accounts.
 * Gated strictly by demo.seed.enabled=true and dev/local/default profiles.
 * Safe and completely idempotent for repeated executions.
 */
@Slf4j
@Component
@Profile({"dev", "local", "default"})
@ConditionalOnProperty(name = "demo.seed.enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
public class IdentityDemoSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        log.info("Checking and seeding IAM baseline roles, permissions, and demo users...");

        seedRoles();
        seedPermissions();
        mapRolePermissions();
        seedDemoUsers();

        log.info("IAM development & demo seeding completed successfully.");
    }

    private void seedRoles() {
        Map<String, String[]> roles = Map.of(
                "PLATFORM_ADMIN", new String[]{"Platform Administrator", "Full administrative authority across the entire platform ecosystem"},
                "PLATFORM_OPERATOR", new String[]{"Platform Operator", "Operational maintenance, monitoring, and service management authority"},
                "SUPPORT", new String[]{"Platform Customer Support", "Read and triage authority for customer issue resolution"},
                "PARTNER_ADMIN", new String[]{"Partner Administrator", "Executive management for partner organizations and networks"},
                "PARTNER_OPERATOR", new String[]{"Partner Operator", "Operational partner workflow and member management"},
                "SELLER_ADMIN", new String[]{"Seller Administrator", "Merchant store, catalog, and relationship management"},
                "SELLER_OPERATOR", new String[]{"Seller Operator", "Store order processing and operations"},
                "CREATOR_ADMIN", new String[]{"Creator Administrator", "Content creator studio and campaign administrative authority"},
                "INFLUENCER_ADMIN", new String[]{"Influencer Administrator", "Influencer agency and campaign management"},
                "CUSTOMER", new String[]{"Customer Account", "Standard end-consumer platform participant"}
        );

        roles.forEach((code, details) -> {
            if (!roleRepository.existsByCode(code)) {
                IamRole role = new IamRole();
                role.setReferenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.ROLE));
                role.setRoleCode(code);
                role.setRoleName(details[0]);
                role.setDescription(details[1]);
                role.setStatusCode("ACTIVE");
                role.setActiveCode("ACTV");
                role.setVersion(0L);
                role.setCreatedAt(Instant.now());
                role.setUpdatedAt(Instant.now());
                roleRepository.save(role);
                log.info("Seeded IAM role: {}", code);
            }
        });
    }

    private void seedPermissions() {
        List<PermissionDef> permissions = List.of(
                new PermissionDef("USER_READ", "Read User Information", "USER", "READ", "Allows viewing user profiles and details"),
                new PermissionDef("USER_CREATE", "Create Platform Users", "USER", "CREATE", "Allows creating new user authentication accounts"),
                new PermissionDef("USER_UPDATE", "Update User Accounts", "USER", "UPDATE", "Allows modifying user account details and status"),
                new PermissionDef("ROLE_READ", "Read Role Information", "ROLE", "READ", "Allows viewing roles and assigned permissions"),
                new PermissionDef("ROLE_ASSIGN", "Assign Roles to Users", "ROLE", "ASSIGN", "Allows assigning authorization roles to accounts"),
                new PermissionDef("ROLE_REVOKE", "Revoke Roles from Users", "ROLE", "REVOKE", "Allows removing assigned roles from accounts"),
                // Party Permissions
                new PermissionDef("PARTY_ALL", "Reach Every Party", "PARTY", "ALL", "Staff access: work with every party, not only linked ones"),
                new PermissionDef("PARTY_READ", "View Party Profiles", "PARTY", "READ", "Allows viewing individuals and business entities"),
                new PermissionDef("PARTY_CREATE", "Create Parties", "PARTY", "CREATE", "Allows onboarding new parties"),
                new PermissionDef("PARTY_UPDATE", "Update Party Details", "PARTY", "UPDATE", "Allows updating party profile data"),
                new PermissionDef("PARTY_USER_READ", "View Party Users", "PARTY_USER", "READ", "Allows viewing user affiliations for a party"),
                new PermissionDef("PARTY_USER_CREATE", "Associate Party Users", "PARTY_USER", "CREATE", "Allows linking IAM users to a party"),
                new PermissionDef("PARTY_ROLE_READ", "View Party Business Roles", "PARTY_ROLE", "READ", "Allows viewing party business roles"),
                new PermissionDef("PARTY_ROLE_ASSIGN", "Assign Party Business Role", "PARTY_ROLE", "ASSIGN", "Allows granting roles to a party"),
                new PermissionDef("PARTY_RELATION_READ", "View Party Relationships", "PARTY_RELATION", "READ", "Allows viewing relationship linkages"),
                new PermissionDef("PARTY_RELATION_CREATE", "Establish Party Relations", "PARTY_RELATION", "CREATE", "Allows establishing inter-party links"),
                new PermissionDef("PARTY_RELATION_UPDATE", "Modify Party Relations", "PARTY_RELATION", "UPDATE", "Allows modifying relationship status"),
                // Network Permissions
                new PermissionDef("NETWORK_READ", "View Party Network Graph", "NETWORK", "READ", "Allows querying visual relationship graph"),
                new PermissionDef("NETWORK_MANAGE", "Manage Party Network Topology", "NETWORK", "MANAGE", "Allows administering party network"),
                // Application domain permissions
                new PermissionDef("WORKFLOW_READ", "View Workflows", "WORKFLOW", "READ", "Allows viewing workflow designs and status"),
                new PermissionDef("WORKFLOW_WRITE", "Design Workflows", "WORKFLOW", "WRITE", "Allows creating and modifying workflows"),
                new PermissionDef("WORKFLOW_EXECUTE", "Run Workflows", "WORKFLOW", "EXECUTE", "Allows starting runs and completing, retrying or cancelling their steps"),
                new PermissionDef("PRODUCT_ALL", "Reach Every Product", "PRODUCT", "ALL", "Staff access: work with the products of every seller"),
                new PermissionDef("PRODUCT_READ", "View Products", "PRODUCT", "READ", "Allows browsing catalog items"),
                new PermissionDef("PRODUCT_WRITE", "Manage Products", "PRODUCT", "WRITE", "Allows modifying product listings"),
                new PermissionDef("ORDER_READ", "View Orders", "ORDER", "READ", "Allows viewing transaction orders"),
                new PermissionDef("ORDER_WRITE", "Manage Orders", "ORDER", "WRITE", "Allows processing and dispatching orders"),
                new PermissionDef("CAMPAIGN_READ", "View Campaigns", "CAMPAIGN", "READ", "Allows viewing active promotions")
        );

        for (PermissionDef def : permissions) {
            if (!permissionRepository.existsByCode(def.code)) {
                IamPermission perm = new IamPermission();
                perm.setReferenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.PERMISSION));
                perm.setPermissionCode(def.code);
                perm.setPermissionName(def.name);
                perm.setResourceCode(def.resource);
                perm.setOperationCode(def.operation);
                perm.setDescription(def.desc);
                perm.setStatusCode("ACTIVE");
                perm.setActiveCode("ACTV");
                perm.setVersion(0L);
                perm.setCreatedAt(Instant.now());
                perm.setUpdatedAt(Instant.now());
                permissionRepository.save(perm);
                log.info("Seeded IAM permission: {}", def.code);
            }
        }
    }

    private void mapRolePermissions() {
        // Map all permissions to PLATFORM_ADMIN
        roleRepository.findByCode("PLATFORM_ADMIN").ifPresent(adminRole -> {
            for (String permCode : List.of(
                    "USER_READ", "USER_CREATE", "USER_UPDATE", "ROLE_READ", "ROLE_ASSIGN", "ROLE_REVOKE",
                    "PARTY_READ", "PARTY_CREATE", "PARTY_UPDATE", "PARTY_USER_READ", "PARTY_USER_CREATE",
                    "PARTY_ROLE_READ", "PARTY_ROLE_ASSIGN", "PARTY_RELATION_READ", "PARTY_RELATION_CREATE",
                    "PARTY_RELATION_UPDATE", "NETWORK_READ", "NETWORK_MANAGE", "WORKFLOW_READ", "WORKFLOW_WRITE",
                    "PRODUCT_READ", "PRODUCT_WRITE", "ORDER_READ", "ORDER_WRITE", "CAMPAIGN_READ",
                    "PARTY_ALL", "WORKFLOW_EXECUTE", "PRODUCT_ALL")) {
                assignPermissionIfMissing(adminRole.getId(), permCode);
            }
        });

        // Partner Admin
        roleRepository.findByCode("PARTNER_ADMIN").ifPresent(role -> {
            for (String permCode : List.of(
                    "PARTY_READ", "PARTY_UPDATE", "PARTY_USER_READ", "PARTY_USER_CREATE",
                    "PARTY_ROLE_READ", "PARTY_RELATION_READ", "PARTY_RELATION_CREATE",
                    "NETWORK_READ", "PRODUCT_READ", "ORDER_READ")) {
                assignPermissionIfMissing(role.getId(), permCode);
            }
        });

        // Partner Operator
        roleRepository.findByCode("PARTNER_OPERATOR").ifPresent(role -> {
            for (String permCode : List.of("PARTY_READ", "PARTY_RELATION_READ", "NETWORK_READ", "ORDER_READ")) {
                assignPermissionIfMissing(role.getId(), permCode);
            }
        });

        // Seller Admin
        roleRepository.findByCode("SELLER_ADMIN").ifPresent(role -> {
            for (String permCode : List.of(
                    "PARTY_READ", "PARTY_UPDATE", "PARTY_USER_READ", "PARTY_RELATION_READ",
                    "PARTY_RELATION_CREATE", "NETWORK_READ", "PRODUCT_READ", "PRODUCT_WRITE",
                    "ORDER_READ", "ORDER_WRITE")) {
                assignPermissionIfMissing(role.getId(), permCode);
            }
        });

        // Seller Operator
        roleRepository.findByCode("SELLER_OPERATOR").ifPresent(role -> {
            for (String permCode : List.of("PARTY_READ", "PARTY_RELATION_READ", "NETWORK_READ", "PRODUCT_READ", "ORDER_READ")) {
                assignPermissionIfMissing(role.getId(), permCode);
            }
        });

        // Creator Admin
        roleRepository.findByCode("CREATOR_ADMIN").ifPresent(role -> {
            for (String permCode : List.of("PARTY_READ", "PARTY_RELATION_READ", "NETWORK_READ", "CAMPAIGN_READ")) {
                assignPermissionIfMissing(role.getId(), permCode);
            }
        });

        // Influencer Admin
        roleRepository.findByCode("INFLUENCER_ADMIN").ifPresent(role -> {
            for (String permCode : List.of("PARTY_READ", "PARTY_RELATION_READ", "NETWORK_READ", "CAMPAIGN_READ")) {
                assignPermissionIfMissing(role.getId(), permCode);
            }
        });

        // Customer
        roleRepository.findByCode("CUSTOMER").ifPresent(role -> {
            for (String permCode : List.of("PARTY_READ", "PRODUCT_READ", "ORDER_READ")) {
                assignPermissionIfMissing(role.getId(), permCode);
            }
        });
    }

    private void assignPermissionIfMissing(Long roleId, String permCode) {
        permissionRepository.findByCode(permCode).ifPresent(p -> {
            if (!permissionRepository.isPermissionAssignedToRole(roleId, p.getId())) {
                permissionRepository.assignPermissionToRole(roleId, p.getId());
            }
        });
    }

    private void seedDemoUsers() {
        // Also ensure default system admin user has Admin@123 password and PLATFORM_ADMIN role
        if (userRepository.existsByUsername("admin")) {
            userRepository.findByUsername("admin").ifPresent(adminUser -> {
                userRepository.updatePassword(adminUser.getId(), passwordEncoder.encode("Admin@123"));
                roleRepository.findByCode("PLATFORM_ADMIN").ifPresent(role -> {
                    if (!roleRepository.isRoleAssignedToUser(adminUser.getId(), role.getId())) {
                        roleRepository.assignRoleToUser(adminUser.getId(), role.getId(), "SYSTEM");
                    }
                });
            });
        }

        List<DemoUserDef> demoUsers = List.of(
                new DemoUserDef("USR202609000000000000000010", "platform.admin", "platform.admin@ecommerce.platform", "Admin@123", "PLATFORM_ADMIN"),
                new DemoUserDef("USR202609000000000000000002", "alice.partner", "alice.partner@partneralpha.com", "Partner@123", "PARTNER_ADMIN"),
                new DemoUserDef("USR202609000000000000000003", "bob.partner", "bob.partner@partneralpha.com", "PartnerOp@123", "PARTNER_OPERATOR"),
                new DemoUserDef("USR202609000000000000000004", "beta.admin", "admin@partnerbeta.com", "Beta@123", "PARTNER_ADMIN"),
                new DemoUserDef("USR202609000000000000000005", "charlie.seller", "charlie.seller@selleralpha.com", "Seller@123", "SELLER_ADMIN"),
                new DemoUserDef("USR202609000000000000000006", "david.seller", "david.seller@selleralpha.com", "SellerOp@123", "SELLER_OPERATOR"),
                new DemoUserDef("USR202609000000000000000007", "emma.creator", "emma@creatoralpha.com", "Creator@123", "CREATOR_ADMIN"),
                new DemoUserDef("USR202609000000000000000008", "grace.influencer", "grace@influenceralpha.com", "Influencer@123", "INFLUENCER_ADMIN"),
                new DemoUserDef("USR202609000000000000000009", "customer.one", "customer.one@example.com", "Customer@123", "CUSTOMER")
        );

        for (DemoUserDef u : demoUsers) {
            IamUser user;
            if (userRepository.existsByUsername(u.username)) {
                user = userRepository.findByUsername(u.username).orElseThrow();
                // Ensure password hash matches expected demo password in dev mode
                userRepository.updatePassword(user.getId(), passwordEncoder.encode(u.password));
            } else {
                user = new IamUser();
                user.setReferenceId(u.referenceId);
                user.setUsername(u.username);
                user.setEmail(u.email);
                user.setPasswordHash(passwordEncoder.encode(u.password));
                user.setStatusCode("ACTIVE");
                user.setActiveCode("ACTV");
                user.setEmailVerified(true);
                user.setFailedLoginCount(0);
                user.setVersion(0L);
                user.setCreatedAt(Instant.now());
                user.setUpdatedAt(Instant.now());
                user = userRepository.save(user);
                log.info("Created demo user account: {}", u.username);
            }

            // Assign role
            final Long userId = user.getId();
            roleRepository.findByCode(u.roleCode).ifPresent(role -> {
                if (!roleRepository.isRoleAssignedToUser(userId, role.getId())) {
                    roleRepository.assignRoleToUser(userId, role.getId(), "SYSTEM");
                    log.info("Assigned role {} to user {}", u.roleCode, u.username);
                }
            });
        }
    }

    private record PermissionDef(String code, String name, String resource, String operation, String desc) {}
    private record DemoUserDef(String referenceId, String username, String email, String password, String roleCode) {}
}
