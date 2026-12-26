package com.ecommerce.platform.party.client;

import com.ecommerce.platform.party.exception.IdentityIntegrationException;
import com.ecommerce.platform.party.security.ServiceTokenIssuer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class IdentityClientImplTest {

    private MockRestServiceServer server;
    private IdentityClientImpl client;

    @BeforeEach
    void setUp() {
        RestTemplate restTemplate = new RestTemplate();
        server = MockRestServiceServer.createServer(restTemplate);
        client = new IdentityClientImpl();
        client.setServiceUrl("http://identity");
        client.setRestTemplate(restTemplate);
        client.setServiceTokenIssuer(new ServiceTokenIssuer());
    }

    private void respond(String json) {
        server.expect(requestTo("http://identity/api/v1/users/detail")).andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", startsWith("Bearer ")))
                .andExpect(jsonPath("$.referenceId").value("USR1"))
                .andRespond(withSuccess(json, MediaType.APPLICATION_JSON));
    }

    @Test
    void mapsUserAndLeavesUnexposedNumericIdNull() {
        respond("{\"success\":true,\"data\":{\"referenceId\":\"USR1\",\"username\":\"ann\",\"statusCode\":\"ACTIVE\",\"activeCode\":\"ACTV\"}}");
        IdentityUserSummary user = client.getUserByReferenceId("USR1").orElseThrow();
        assertEquals("ann", user.getUsername());
        assertNull(user.getId());
        server.verify();
    }

    @Test
    void lockedUserIsNotActive() {
        respond("{\"success\":true,\"data\":{\"referenceId\":\"USR1\",\"statusCode\":\"LOCKED\",\"activeCode\":\"ACTV\"}}");
        assertFalse(client.validateUserActive("USR1"));
    }

    @Test
    void unknownUserIsEmptyRatherThanAnOutage() {
        server.expect(requestTo("http://identity/api/v1/users/detail")).andRespond(withResourceNotFound());
        assertTrue(client.getUserByReferenceId("USR1").isEmpty());
    }

    @Test
    void outagePropagatesInsteadOfFabricatingAUser() {
        server.expect(requestTo("http://identity/api/v1/users/detail")).andRespond(withServerError());
        assertThrows(IdentityIntegrationException.class, () -> client.getUserByReferenceId("USR1"));
    }
}
