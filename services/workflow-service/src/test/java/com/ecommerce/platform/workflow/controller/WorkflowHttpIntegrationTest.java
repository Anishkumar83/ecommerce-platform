package com.ecommerce.platform.workflow.controller;

import com.ecommerce.platform.workflow.AbstractIntegrationTest;
import com.ecommerce.platform.workflow.security.ServiceTokenIssuer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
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
}
