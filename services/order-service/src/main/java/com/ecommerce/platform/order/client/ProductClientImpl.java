package com.ecommerce.platform.order.client;

import com.ecommerce.platform.order.dto.request.CheckoutRequest;
import com.ecommerce.platform.order.exception.OrderException;
import com.ecommerce.platform.order.security.ServiceTokenIssuer;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.client.HttpClientErrorException;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Setter
@NoArgsConstructor
public class ProductClientImpl implements ProductClient {

    private final ServiceClient client = new ServiceClient();
    private String serviceUrl;
    private ServiceTokenIssuer serviceTokenIssuer;

    @Override
    public List<ReservedLine> reserve(String checkoutReference, String pincode, List<CheckoutRequest.Line> lines) {
        try {
            JsonNode reserved = post("/stock/reserve", Map.of("sourceReference", checkoutReference, "pincode", pincode, "lines", lines));
            List<ReservedLine> result = new ArrayList<>();
            for (JsonNode n : reserved) {
                result.add(new ReservedLine(n.path("productReferenceId").asText(), n.path("name").asText(), n.path("sku").asText(),
                        n.path("price").decimalValue(), n.path("currencyCode").asText(), n.path("quantity").asInt(),
                        n.path("sellerPartyReferenceId").asText(), n.path("sellerName").asText(),
                        n.hasNonNull("imageReferenceId") ? n.path("imageReferenceId").asText() : null,
                        n.hasNonNull("sizeCode") ? n.path("sizeCode").asText() : null));
            }
            return result;
        } catch (HttpClientErrorException.Conflict ex) {
            throw OrderException.conflict(messageOf(ex));
        } catch (Exception ex) {
            throw OrderException.unavailable("Your order could not be placed. Nothing was bought. Try again in a moment.", ex);
        }
    }

    @Override
    public void hold(String returnReference, List<Goods> goods) {
        try {
            post("/stock/reserve", Map.of("sourceReference", returnReference, "lines", goods));
        } catch (HttpClientErrorException.Conflict ex) {
            // The end of the sentence is meant for customers with a bag.
            throw OrderException.conflict(messageOf(ex).replaceAll(" (Check your bag|Remove it from your bag).*", "") + " Reject the exchange, or ask for another size.");
        } catch (Exception ex) {
            throw OrderException.unavailable("The new size could not be set aside. Try again in a moment.", ex);
        }
    }

    @Override
    public void takeBack(String returnReference, List<Goods> goods) {
        try {
            post("/stock/return", Map.of("sourceReference", returnReference, "lines", goods));
        } catch (Exception ex) {
            throw OrderException.unavailable("The returned goods could not be counted.", ex);
        }
    }

    @Override
    public void release(String checkoutReference, List<String> productReferences) {
        Map<String, Object> body = new HashMap<>();
        body.put("sourceReference", checkoutReference);
        body.put("productReferenceIds", productReferences);
        try {
            post("/stock/release", body);
        } catch (Exception ex) {
            throw OrderException.unavailable("The stock could not be given back.", ex);
        }
    }

    private JsonNode post(String path, Object body) throws Exception {
        return client.post(serviceUrl + "/api/v1/product" + path, body, "Bearer " + serviceTokenIssuer.issue());
    }

    /** product-service words these for the customer. */
    private String messageOf(HttpClientErrorException ex) {
        try {
            return client.read(ex.getResponseBodyAsString()).path("message").asText("Something in your bag has changed.");
        } catch (Exception unreadable) {
            return "Something in your bag has changed.";
        }
    }
}
