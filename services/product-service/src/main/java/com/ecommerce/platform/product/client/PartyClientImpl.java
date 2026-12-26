package com.ecommerce.platform.product.client;

import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.web.filter.CorrelationIdFilter;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.slf4j.MDC;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Setter
@NoArgsConstructor
public class PartyClientImpl implements PartyClient {

    private static final int PAGE_SIZE = 100;

    private String serviceUrl;
    private int connectTimeoutMs = 3000;
    private int readTimeoutMs = 5000;
    private RestTemplate restTemplate;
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
            String response = restTemplate.postForObject(serviceUrl + "/api/v1/party/search", new HttpEntity<>(body, headers()), String.class);
            List<SellerResponse> sellers = new ArrayList<>();
            for (JsonNode party : objectMapper.readTree(response).path("data").path("content")) {
                sellers.add(new SellerResponse(party.path("referenceId").asText(), party.path("displayName").asText(),
                        "ACTIVE".equals(party.path("statusCode").asText())));
            }
            return sellers;
        } catch (Exception ex) {
            throw ProductException.partyServiceFailed(ex);
        }
    }

    @Override
    public Optional<SellerResponse> findSeller(String partyReferenceId) {
        return findSellers(partyReferenceId).stream().filter(s -> s.partyReferenceId().equals(partyReferenceId)).findFirst();
    }

    private HttpHeaders headers() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes request) {
            headers.set(HttpHeaders.AUTHORIZATION, request.getRequest().getHeader(HttpHeaders.AUTHORIZATION));
        }
        String correlationId = MDC.get(CorrelationIdFilter.MDC_CORRELATION_ID);
        if (correlationId != null) {
            headers.set(CorrelationIdFilter.CORRELATION_ID_HEADER, correlationId);
        }
        return headers;
    }
}
