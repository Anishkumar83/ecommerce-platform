package com.ecommerce.platform.product.client;

import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.security.ServiceTokenIssuer;
import com.ecommerce.platform.web.filter.CorrelationIdFilter;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Slf4j
@Setter
@NoArgsConstructor
public class PartyClientImpl implements PartyClient {

    private static final int PAGE_SIZE = 100;
    private static final Duration REMEMBER_FOR = Duration.ofMinutes(1);

    private record Snapshot(Set<String> sellers, Instant readAt) {
    }

    private String serviceUrl;
    private int connectTimeoutMs = 3000;
    private int readTimeoutMs = 5000;
    private RestTemplate restTemplate;
    private ServiceTokenIssuer serviceTokenIssuer;
    private volatile Snapshot activeSellers;
    private ObjectMapper objectMapper = new ObjectMapper();

    public void init() {
        if (restTemplate == null) {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(connectTimeoutMs);
            factory.setReadTimeout(readTimeoutMs);
            restTemplate = new RestTemplate(factory);
        }
    }

    @Override
    public List<SellerResponse> findSellers(String query) {
        Map<String, Object> body = new HashMap<>(Map.of("roleCode", "SELLER", "page", 0, "size", PAGE_SIZE));
        if (query != null && !query.isBlank()) {
            body.put("query", query.trim());
        }
        try {
            return sellersIn(search(body, callerToken()));
        } catch (Exception ex) {
            throw ProductException.partyServiceFailed(ex);
        }
    }

    @Override
    public Set<String> findActiveSellers() {
        Snapshot known = activeSellers;
        if (known != null && known.readAt().isAfter(Instant.now().minus(REMEMBER_FOR))) {
            return known.sellers();
        }
        try {
            Set<String> sellers = new HashSet<>();
            JsonNode page;
            int number = 0;
            do {
                page = search(Map.of("roleCode", "SELLER", "statusCode", "ACTIVE", "page", number++, "size", PAGE_SIZE), "Bearer " + serviceTokenIssuer.issue());
                sellersIn(page).forEach(s -> sellers.add(s.partyReferenceId()));
            } while (number < page.path("totalPages").asInt());
            activeSellers = new Snapshot(Set.copyOf(sellers), Instant.now());
            return activeSellers.sellers();
        } catch (Exception ex) {
            if (known == null) {
                throw ProductException.partyServiceFailed(ex);
            }
            // A shop with slightly old information beats a closed shop.
            log.warn("Sellers could not be refreshed, using those from {}: {}", known.readAt(), ex.getMessage());
            return known.sellers();
        }
    }

    private JsonNode search(Map<String, Object> body, String authorization) throws Exception {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set(HttpHeaders.AUTHORIZATION, authorization);
        String correlationId = MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID);
        if (correlationId != null) {
            headers.set(CorrelationIdFilter.CORRELATION_ID_HEADER, correlationId);
        }
        return objectMapper.readTree(restTemplate.postForObject(serviceUrl + "/api/v1/party/search", new HttpEntity<>(body, headers), String.class)).path("data");
    }

    private static List<SellerResponse> sellersIn(JsonNode page) {
        List<SellerResponse> sellers = new ArrayList<>();
        for (JsonNode party : page.path("content")) {
            sellers.add(new SellerResponse(party.path("referenceId").asText(), party.path("displayName").asText(),
                    "ACTIVE".equals(party.path("statusCode").asText())));
        }
        return sellers;
    }

    @Override
    public Optional<SellerResponse> findSeller(String partyReferenceId) {
        return findSellers(partyReferenceId).stream().filter(s -> s.partyReferenceId().equals(partyReferenceId)).findFirst();
    }

    private static String callerToken() {
        return RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes request
                ? request.getRequest().getHeader(HttpHeaders.AUTHORIZATION) : null;
    }
}
