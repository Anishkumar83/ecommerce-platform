package com.ecommerce.platform.order;

import com.ecommerce.platform.order.client.PartyClient;
import com.ecommerce.platform.order.client.ProductClient;
import com.ecommerce.platform.order.client.ProductClient.ReservedLine;
import com.ecommerce.platform.order.exception.OrderException;
import com.ecommerce.platform.order.service.CheckoutService;
import com.jayway.jsonpath.JsonPath;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.DefaultMockMvcBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Real tokens, filters and database; the other services are replaced. Every test uses its own customers and sellers. */
@SpringBootTest
class OrderIntegrationTest extends AbstractIntegrationTest {

    private static final String[] SELLER = {"ORDER_READ", "ORDER_WRITE"};

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private CheckoutService checkoutService;
    @Value("${jwt.secret}") private String secret;
    @MockitoBean(name = "partyClient") private PartyClient partyClient;
    @MockitoBean(name = "productClient") private ProductClient productClient;
    private MockMvc mockMvc;
    private String ann;
    private String bob;
    private String speaker;

    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
        String id = UUID.randomUUID().toString().substring(0, 8);
        ann = "ANN-" + id;
        bob = "BOB-" + id;
        speaker = "P1-" + id;
        when(partyClient.findOwnSellers()).thenReturn(Set.of("S1-" + id));
        when(productClient.reserve(any(), any(), any())).thenReturn(List.of(
                new ReservedLine(speaker, "Speaker", "SP", new BigDecimal("10.50"), "INR", 2, "S1-" + id, "Shop One", "IMG-1", "M"),
                new ReservedLine("P2-" + id, "Lamp", "LA", new BigDecimal("5.00"), "INR", 1, "S2-" + id, "Shop Two", null, null)));
    }

    private ResultActions call(String path, String body, String user, String... permissions) throws Exception {
        String token = Jwts.builder().subject(user + "@example.com").claim("userReferenceId", user).claim("roles", List.of("SOME_ROLE"))
                .claim("permissions", List.of(permissions)).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
        return mockMvc.perform(post("/api/v1/order" + path).header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions buy(String user) throws Exception {
        return call("/checkout", """
                {"requestId":"R1","address":{"recipientName":"Ann Lee","phone":"98765 43210","line1":"1 Road","city":"Bengaluru","state":"Karnataka","postalCode":"560034","countryCode":"IN"},
                 "lines":[{"productReferenceId":"P1","quantity":2,"expectedPrice":10.50},{"productReferenceId":"P2","quantity":1,"expectedPrice":5}]}""", user, "ORDER_PLACE");
    }

    private String[] place() throws Exception {
        String json = buy(ann).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return new String[]{JsonPath.read(json, "$.data[0].referenceId"), JsonPath.read(json, "$.data[1].referenceId")};
    }

    private ResultActions mine(String user) throws Exception {
        return call("/mine", "{}", user, "ORDER_PLACE");
    }

    private static String ref(String reference) {
        return "{\"referenceId\":\"" + reference + "\"}";
    }

    private static String move(String reference, int version, String status) {
        return "{\"referenceId\":\"%s\",\"version\":%d,\"statusCode\":\"%s\",\"trackingNumber\":\"%s\"}"
                .formatted(reference, version, status, "SHIPPED".equals(status) ? "TRK-9" : "");
    }

    private String checkoutStatus() {
        return jdbc.queryForObject("SELECT status_code FROM orders.checkout WHERE customer_user_reference_id = ?", String.class, ann);
    }

    @Test
    void aCartBecomesOneOrderPerSeller() throws Exception {
        buy(ann).andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].totalAmount").value(21.0)).andExpect(jsonPath("$.data[0].lines[0].productName").value("Speaker"))
                .andExpect(jsonPath("$.data[1].sellerName").value("Shop Two"))
                .andExpect(jsonPath("$.data[0].lines[0].sizeCode").value("M")).andExpect(jsonPath("$.data[1].lines[0].sizeCode").isEmpty());
        mine(ann).andExpect(jsonPath("$.data.totalElements").value(2));
    }

    @Test
    void pressingTwiceBuysOnce() throws Exception {
        String first = buy(ann).andReturn().getResponse().getContentAsString();
        String second = buy(ann).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertEquals((String) JsonPath.read(first, "$.data[0].referenceId"), JsonPath.read(second, "$.data[0].referenceId"));
        verify(productClient, times(1)).reserve(any(), any(), any());
        // The same id from somebody else is their own purchase, not a view of this one.
        buy(bob).andExpect(status().isOk());
        mine(bob).andExpect(jsonPath("$.data.totalElements").value(2));
        mine(ann).andExpect(jsonPath("$.data.totalElements").value(2));
    }

    @Test
    void whenStockIsRefusedNothingIsBoughtAndTheReasonIsShown() throws Exception {
        when(productClient.reserve(any(), any(), any())).thenThrow(OrderException.conflict("There are not enough units of Lamp left."));
        buy(ann).andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("There are not enough units of Lamp left."));
        verify(productClient).release(any(), isNull());
        assertEquals("FAILED", checkoutStatus());
        mine(ann).andExpect(jsonPath("$.data.totalElements").value(0));
    }

    @Test
    void stockIsGivenBackLaterWhenProductServiceIsDown() throws Exception {
        when(productClient.reserve(any(), any(), any())).thenThrow(OrderException.unavailable("Down", null));
        doThrow(OrderException.unavailable("Down", null)).when(productClient).release(any(), any());
        buy(ann).andExpect(status().isBadGateway());
        assertEquals("UNDOING", checkoutStatus());

        doNothing().when(productClient).release(any(), any());
        checkoutService.finishLooseEnds();
        assertEquals("UNDOING", checkoutStatus(), "A recent checkout may still be running");
        jdbc.update("UPDATE orders.checkout SET created_at = created_at - INTERVAL '10 minutes' WHERE customer_user_reference_id = ?", ann);
        checkoutService.finishLooseEnds();
        assertEquals("FAILED", checkoutStatus());
    }

    @Test
    void customersReachOnlyTheirOwnOrdersAndNoBackOffice() throws Exception {
        String order = place()[0];
        call("/mine/detail", ref(order), bob, "ORDER_PLACE").andExpect(status().isNotFound());
        call("/mine/cancel", ref(order), bob, "ORDER_PLACE").andExpect(status().isNotFound());
        call("/mine/detail", ref(order), ann, "ORDER_PLACE").andExpect(status().isOk()).andExpect(jsonPath("$.data.events.length()").value(1));
        for (String path : List.of("/search", "/detail", "/status", "/stats")) {
            call(path, move(order, 0, "PACKED"), ann, "ORDER_PLACE").andExpect(status().isForbidden());
        }
    }

    @Test
    void sellersReachOnlyTheirOwnOrders() throws Exception {
        String[] orders = place();
        call("/search", "{}", "SAM", SELLER).andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].referenceId").value(orders[0]));
        call("/detail", ref(orders[1]), "SAM", SELLER).andExpect(status().isNotFound());
        call("/status", move(orders[1], 0, "PACKED"), "SAM", SELLER).andExpect(status().isNotFound());
        call("/stats", "{}", "SAM", SELLER).andExpect(jsonPath("$.data.byStatus.PLACED").value(1)).andExpect(jsonPath("$.data.sales[0].amount").value(21.0))
                .andExpect(jsonPath("$.data.daily.length()").value(30)).andExpect(jsonPath("$.data.topProducts.length()").value(1));
        call("/search", "{\"query\":\"" + ann + "\"}", "STAFF", "ORDER_READ", "ORDER_ALL").andExpect(jsonPath("$.data.totalElements").value(2));
    }

    @Test
    void ordersMoveForwardOnly() throws Exception {
        String order = place()[0];
        call("/status", move(order, 0, "DELIVERED"), "SAM", SELLER).andExpect(status().isConflict());
        call("/status", move(order, 0, "PACKED"), "SAM", SELLER).andExpect(status().isOk());
        call("/mine/cancel", ref(order), ann, "ORDER_PLACE").andExpect(status().isConflict());
        call("/status", move(order, 0, "SHIPPED"), "SAM", SELLER).andExpect(status().isConflict());
        call("/status", move(order, 1, "SHIPPED"), "SAM", SELLER).andExpect(status().isOk()).andExpect(jsonPath("$.data.trackingNumber").value("TRK-9"));
        call("/status", move(order, 2, "CANCELLED"), "SAM", SELLER).andExpect(status().isConflict());
        call("/status", move(order, 2, "DELIVERED"), "SAM", SELLER).andExpect(status().isOk()).andExpect(jsonPath("$.data.trackingNumber").value("TRK-9"))
                .andExpect(jsonPath("$.data.events.length()").value(4)).andExpect(jsonPath("$.data.nextStatuses.length()").value(0));
    }

    @Test
    void cancellingGivesBackOnlyThatOrdersStock() throws Exception {
        String order = place()[0];
        doThrow(OrderException.unavailable("Down", null)).when(productClient).release(any(), any());
        call("/mine/cancel", ref(order), ann, "ORDER_PLACE").andExpect(status().isOk()).andExpect(jsonPath("$.data.statusCode").value("CANCELLED"));
        doNothing().when(productClient).release(any(), any());
        checkoutService.finishLooseEnds();
        checkoutService.finishLooseEnds();
        verify(productClient, times(2)).release(any(), eq(List.of(speaker)));
    }

    @Test
    void incompleteAddressesAreRefused() throws Exception {
        call("/checkout", "{\"requestId\":\"R\",\"address\":{\"recipientName\":\"\"},\"lines\":[]}", ann, "ORDER_PLACE").andExpect(status().isBadRequest());
    }
}
