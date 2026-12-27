package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.workflow.AbstractIntegrationTest;
import com.ecommerce.platform.workflow.security.ServiceTokenIssuer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.DefaultMockMvcBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import jakarta.servlet.Filter;

import java.util.Collection;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Drives the real JSON mapper, filters, services and database together. */
@SpringBootTest
class WorkflowHttpIntegrationTest extends AbstractIntegrationTest {

    private static final String SEARCH = "/api/v1/workflow/definitions/search";

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private ServiceTokenIssuer tokens;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
    }

    @Test
    void omittedPagingFieldsUseDefaults() throws Exception {
        mockMvc.perform(post(SEARCH).header("Authorization", "Bearer " + tokens.issue())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"workflowCode\":\"PARTNER_ONBOARDING\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.content.length()").value(2));
    }

    @Test
    void requestsWithoutATokenAreRejected() throws Exception {
        mockMvc.perform(post(SEARCH).contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isUnauthorized());
    }

    @Test
    void malformedJsonIs400AndNonPostIs405() throws Exception {
        mockMvc.perform(post(SEARCH).header("Authorization", "Bearer " + tokens.issue())
                .contentType(MediaType.APPLICATION_JSON).content("{oops")).andExpect(status().isBadRequest());
        mockMvc.perform(get(SEARCH).header("Authorization", "Bearer " + tokens.issue())).andExpect(status().isMethodNotAllowed());
    }

    @Test
    void eachPermissionOpensOnlyItsOwnEndpoints() throws Exception {
        expect("/definitions/search", 403);
        expect("/definitions/search", 403, "PARTY_READ");
        expect("/definitions/search", 200, "WORKFLOW_READ");
        expect("/definitions/publish", 403, "WORKFLOW_READ", "WORKFLOW_EXECUTE");
        expect("/instances/start", 403, "WORKFLOW_READ", "WORKFLOW_WRITE");
        expect("/instances/cancel", 403, "WORKFLOW_READ");
    }

    @Test
    void nobodySignsAStepAsSomebodyElse() throws Exception {
        String business = "\"businessReferenceId\":\"PTY-ACT\",\"actor\":\"somebody.else\"";
        call("/instances/start", "{\"workflowCode\":\"PARTNER_ONBOARDING\",\"businessType\":\"PARTY\"," + business + "}", "WORKFLOW_EXECUTE").andExpect(status().isOk());
        expect("/activity/search", 403, "WORKFLOW_READ", "WORKFLOW_WRITE", "WORKFLOW_EXECUTE");
        call("/activity/search", "{\"organizationReferenceId\":\"PTY-ACT\"}", "ACTIVITY_READ")
                .andExpect(jsonPath("$.data.items[0].eventCode").value("WORKFLOW_STARTED")).andExpect(jsonPath("$.data.items[0].actor").value("someone"));
    }

    private void expect(String path, int status, String... permissions) throws Exception {
        call(path, "{}", permissions).andExpect(status().is(status));
    }

    private ResultActions call(String path, String body, String... permissions) throws Exception {
        String token = io.jsonwebtoken.Jwts.builder().subject("someone").claim("roles", java.util.List.of("CUSTOMER"))
                .claim("permissions", java.util.List.of(permissions))
                .expiration(new java.util.Date(System.currentTimeMillis() + 60_000))
                .signWith(io.jsonwebtoken.security.Keys.hmacShaKeyFor(tokens.getSecret().getBytes(java.nio.charset.StandardCharsets.UTF_8))).compact();
        return mockMvc.perform(post("/api/v1/workflow" + path).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }
}
