package com.ecommerce.platform.product.client;

import com.ecommerce.platform.product.constants.IndianStates;
import com.ecommerce.platform.product.domain.Pincode;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** Sends nothing but the PIN code: this service belongs to somebody else. */
@Setter
@NoArgsConstructor
public class PincodeClientImpl implements PincodeClient {

    private String serviceUrl;
    private int connectTimeoutMs = 2000;
    private int readTimeoutMs = 4000;
    private RestTemplate restTemplate;
    private ObjectMapper objectMapper = new ObjectMapper();

    public void init() {
        if (restTemplate == null) {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(connectTimeoutMs);
            factory.setReadTimeout(readTimeoutMs);
            restTemplate = new RestTemplate(factory);
            // It hangs up on the name Java gives itself.
            restTemplate.getInterceptors().add((request, body, execution) -> {
                request.getHeaders().set("User-Agent", "pincode-lookup/1.0");
                return execution.execute(request, body);
            });
        }
    }

    @Override
    public Optional<Pincode> find(String pincode) {
        JsonNode answer;
        try {
            answer = objectMapper.readTree(restTemplate.getForObject(serviceUrl + "/pincode/" + pincode, String.class)).path(0);
        } catch (Exception ex) {
            throw new IllegalStateException("No answer from the PIN code service: " + ex.getMessage(), ex);
        }
        JsonNode offices = answer.path("PostOffice");
        if (!offices.isArray() || offices.isEmpty()) {
            if (answer.path("Message").asText().startsWith("No records")) {
                return Optional.empty();
            }
            throw new IllegalStateException("Unexpected answer from the PIN code service");
        }
        List<String> areas = new ArrayList<>();
        // Offices that deliver come first: those are the areas people live in.
        for (boolean delivers : new boolean[]{true, false}) {
            for (JsonNode office : offices) {
                String name = office.path("Name").asText().replace("|", "/").trim();
                if (delivers == "Delivery".equals(office.path("DeliveryStatus").asText()) && !name.isEmpty() && !areas.contains(name)) {
                    areas.add(name);
                }
            }
        }
        JsonNode first = offices.get(0);
        String state = IndianStates.find(first.path("State").asText())
                .orElseThrow(() -> new IllegalStateException("Unknown state from the PIN code service: " + first.path("State").asText()));
        String city = first.path("District").asText().trim();
        // India Post names districts. In the big cities people write something else.
        if ("Delhi".equals(state) && !"New Delhi".equals(city)) {
            city = "Delhi";
        } else if (city.startsWith("Bangalore") && !city.contains("Rural") || "Bengaluru Urban".equals(city)) {
            city = "Bengaluru";
        } else if ("Mumbai Suburban".equals(city)) {
            city = "Mumbai";
        }
        if (city.isEmpty() || city.length() > 100) {
            throw new IllegalStateException("Unexpected district from the PIN code service");
        }
        return Optional.of(new Pincode(pincode, city, state, List.copyOf(areas), Instant.now()));
    }
}
