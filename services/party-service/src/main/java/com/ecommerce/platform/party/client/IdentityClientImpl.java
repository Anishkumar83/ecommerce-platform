package com.ecommerce.platform.party.client;

import com.ecommerce.platform.party.exception.IdentityIntegrationException;
import com.ecommerce.platform.web.filter.CorrelationIdFilter;
import com.ecommerce.platform.party.security.ServiceTokenIssuer;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.util.Map;
import java.util.Optional;

@Slf4j
@Setter
@NoArgsConstructor
public class IdentityClientImpl implements IdentityClient {

    private String serviceUrl = "http://localhost:8081";
    private int connectTimeoutMs = 3000;
    private int readTimeoutMs = 5000;
    private RestTemplate restTemplate;
    private ObjectMapper objectMapper = new ObjectMapper();
    private ServiceTokenIssuer serviceTokenIssuer;

    public void init() {
        if (this.restTemplate == null) {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(connectTimeoutMs);
            factory.setReadTimeout(readTimeoutMs);
            this.restTemplate = new RestTemplate(factory);
        }
    }

    @Override
    public Optional<IdentityUserSummary> getUserByReferenceId(String userReferenceId) {
        init();
        String url = serviceUrl + "/api/v1/users/detail";
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            if (serviceTokenIssuer != null) {
                headers.setBearerAuth(serviceTokenIssuer.issue());
            }

            String correlationId = MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID);
            String executionId = MDC.get(CorrelationIdFilter.MDC_EXECUTION_ID);
            if (correlationId != null) headers.set(CorrelationIdFilter.CORRELATION_ID_HEADER, correlationId);
            if (executionId != null) headers.set(CorrelationIdFilter.EXECUTION_ID_HEADER, executionId);

            Map<String, String> requestBody = Map.of("referenceId", userReferenceId);
            HttpEntity<Map<String, String>> request = new HttpEntity<>(requestBody, headers);

            log.debug("Calling Identity Service: {} with ref={}", url, userReferenceId);
            ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                boolean success = root.path("success").asBoolean(false);
                if (success && root.hasNonNull("data")) {
                    JsonNode data = root.get("data");
                    IdentityUserSummary user = IdentityUserSummary.builder()
                            .id(data.hasNonNull("id") ? data.get("id").asLong() : null)
                            .referenceId(data.path("referenceId").asText())
                            .username(data.path("username").asText())
                            .email(data.path("email").asText())
                            .statusCode(data.path("statusCode").asText())
                            .activeCode(data.path("activeCode").asText())
                            .emailVerified(data.path("emailVerified").asBoolean(false))
                            .build();
                    return Optional.of(user);
                }
            }
            return Optional.empty();
        } catch (HttpClientErrorException.NotFound ex) {
            log.warn("User {} does not exist in Identity Service", userReferenceId);
            return Optional.empty();
        } catch (Exception ex) {
            log.error("Identity Service user lookup failed for refId {}: {}", userReferenceId, ex.getMessage());
            throw new IdentityIntegrationException("Failed to resolve user from Identity Service: " + ex.getMessage(), ex);
        }
    }

    @Override
    public boolean validateUserActive(String userReferenceId) {
        return getUserByReferenceId(userReferenceId)
                .map(u -> "ACTV".equalsIgnoreCase(u.getActiveCode()) && "ACTIVE".equalsIgnoreCase(u.getStatusCode()))
                .orElse(false);
    }
}
