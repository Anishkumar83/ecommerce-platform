package com.ecommerce.platform.order.client;

import com.ecommerce.platform.order.exception.OrderException;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@Setter
@NoArgsConstructor
public class PartyClientImpl implements PartyClient {

    private final ServiceClient client = new ServiceClient();
    private String serviceUrl;

    @Override
    public Set<String> findOwnSellers() {
        String token = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes()).getRequest().getHeader(HttpHeaders.AUTHORIZATION);
        try {
            Set<String> sellers = new HashSet<>();
            JsonNode found = client.post(serviceUrl + "/api/v1/party/search", Map.of("roleCode", "SELLER", "page", 0, "size", 100), token);
            found.path("content").forEach(party -> sellers.add(party.path("referenceId").asText()));
            return sellers;
        } catch (Exception ex) {
            throw OrderException.unavailable("Your sellers could not be looked up. Try again in a moment.", ex);
        }
    }
}
