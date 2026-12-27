package com.ecommerce.platform.party.security;

import com.ecommerce.platform.party.AbstractIntegrationTest;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.DefaultMockMvcBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Collection;
import java.util.Date;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Sends real tokens through the real filters: who gets in, and to whose records. */
@SpringBootTest
class PartyAccessIntegrationTest extends AbstractIntegrationTest {

    private static final String[] SELLER = {"PARTY_READ", "PARTY_UPDATE", "PARTY_USER_READ", "PARTY_RELATION_READ", "PARTY_RELATION_CREATE", "NETWORK_READ"};
    private static final String[] SUPPORT = {"PARTY_ALL", "PARTY_READ"};

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private JdbcTemplate jdbc;
    @Value("${jwt.secret}") private String secret;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();

        jdbc.update("DELETE FROM party_mgmt.party WHERE reference_id IN ('ACC-MINE', 'ACC-OTHER')");
        for (String ref : List.of("ACC-MINE", "ACC-OTHER")) {
            jdbc.update("INSERT INTO party_mgmt.party (reference_id, type_code, display_name, status_code) VALUES (?, 'ENTITY', ?, 'ACTIVE')", ref, ref);
            jdbc.update("INSERT INTO party_mgmt.party_address (reference_id, party_id, address_type, address_line1, city, postal_code, country_code) "
                    + "SELECT ?, id, 'BUSINESS', '1 Road', 'Town', '1000', 'US' FROM party_mgmt.party WHERE reference_id = ?", ref + "-ADDR", ref);
        }
        jdbc.update("INSERT INTO party_mgmt.party_user (reference_id, party_id, user_reference_id, relation_code) "
                + "SELECT 'ACC-LINK', id, 'USR-SELLER', 'OWNER' FROM party_mgmt.party WHERE reference_id = 'ACC-MINE'");
    }

    private ResultActions call(String path, String body, String user, String... permissions) throws Exception {
        String token = Jwts.builder().subject(user).claim("userReferenceId", user).claim("roles", List.of("SOME_ROLE"))
                .claim("permissions", List.of(permissions)).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
        var request = post("/api/v1/party" + path).header("Authorization", "Bearer " + token);
        return mockMvc.perform(body == null ? request : request.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void aTokenWithoutThePermissionIsRefused() throws Exception {
        call("/search", "{}", "USR-SELLER").andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
        call("/create", "{\"typeCode\":\"PERSON\",\"displayName\":\"X\"}", "USR-SELLER", SELLER).andExpect(status().isForbidden());
        call("/address/delete", "{\"referenceId\":\"ACC-MINE-ADDR\"}", "USR-STAFF", SUPPORT).andExpect(status().isForbidden());
    }

    @Test
    void sellersSeeTheirOwnPartyOnly() throws Exception {
        call("/detail", "{\"referenceId\":\"ACC-MINE\"}", "USR-SELLER", SELLER).andExpect(status().isOk());
        call("/detail", "{\"referenceId\":\"ACC-OTHER\"}", "USR-SELLER", SELLER).andExpect(status().isForbidden());
        call("/detail", "{\"referenceId\":\"DOES-NOT-EXIST\"}", "USR-SELLER", SELLER).andExpect(status().isForbidden());

        // Naming somebody else in the body must not widen the list, and neither must sending no body.
        for (String body : new String[]{"{}", "{\"linkedUserReferenceId\":null,\"query\":\"ACC\"}", null}) {
            call("/search", body, "USR-SELLER", SELLER).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.totalElements").value(1))
                    .andExpect(jsonPath("$.data.content[0].referenceId").value("ACC-MINE"));
        }
    }

    @Test
    void sellersCannotReachOthersThroughRelatedRecords() throws Exception {
        String other = "{\"partyReferenceId\":\"ACC-OTHER\"}";
        for (String path : List.of("/address/search", "/contact/search", "/role/list", "/user/search", "/relation/search", "/network/search", "/network/detail", "/audit/search")) {
            call(path, other, "USR-SELLER", SELLER).andExpect(status().isForbidden());
        }
        for (String path : List.of("/user/search", "/relation/search", "/network/search", "/audit/search")) {
            call(path, null, "USR-SELLER", SELLER).andExpect(status().isForbidden());
        }
        call("/address/delete", "{\"referenceId\":\"ACC-OTHER-ADDR\"}", "USR-SELLER", SELLER).andExpect(status().isForbidden());
        // Their own party, but somebody else's address.
        call("/address/save", "{\"referenceId\":\"ACC-OTHER-ADDR\",\"partyReferenceId\":\"ACC-MINE\",\"addressType\":\"BUSINESS\",\"addressLine1\":\"Stolen\","
                + "\"city\":\"Town\",\"postalCode\":\"1000\",\"countryCode\":\"US\"}", "USR-SELLER", SELLER).andExpect(status().isNotFound());
    }

    @Test
    void sellersCannotApproveThemselves() throws Exception {
        call("/status", "{\"referenceId\":\"ACC-MINE\",\"statusCode\":\"ACTIVE\",\"version\":0}", "USR-SELLER", SELLER).andExpect(status().isForbidden());
        call("/stats", null, "USR-SELLER", SELLER).andExpect(status().isForbidden());
    }

    @Test
    void anEndedLinkEndsAccess() throws Exception {
        jdbc.update("UPDATE party_mgmt.party_user SET active_code = 'INACTV' WHERE reference_id = 'ACC-LINK'");
        call("/detail", "{\"referenceId\":\"ACC-MINE\"}", "USR-SELLER", SELLER).andExpect(status().isForbidden());
    }

    @Test
    void staffSeeEveryParty() throws Exception {
        call("/detail", "{\"referenceId\":\"ACC-OTHER\"}", "USR-STAFF", SUPPORT).andExpect(status().isOk());
        call("/search", "{\"query\":\"ACC-\"}", "USR-STAFF", SUPPORT).andExpect(jsonPath("$.data.totalElements").value(2));
    }

    @Test
    void theHistoryNamesThePersonAndOnlyAdministratorsReadAllOfIt() throws Exception {
        call("/contact/save", "{\"partyReferenceId\":\"ACC-MINE\",\"contactType\":\"EMAIL\",\"contactValue\":\"a@example.com\"}", "USR-SELLER", SELLER).andExpect(status().isOk());
        call("/activity/search", "{}", "USR-SELLER", SELLER).andExpect(status().isForbidden());
        call("/activity/search", "{\"organizationReferenceId\":\"ACC-MINE\"}", "USR-ADMIN", "ACTIVITY_READ").andExpect(jsonPath("$.data.items[0].actor").value("USR-SELLER"))
                .andExpect(jsonPath("$.data.items[0].eventCode").value("CONTACT_CREATED")).andExpect(jsonPath("$.data.items[0].byCode").value("ORGANIZATION"));
    }
}
