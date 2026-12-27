package com.ecommerce.platform.order;

import java.util.ArrayList;
import com.ecommerce.platform.order.client.PartyClient;
import com.ecommerce.platform.order.client.ProductClient.Goods;
import com.ecommerce.platform.order.client.ProductClient.ReservedLine;
import com.ecommerce.platform.order.client.ProductClient;
import com.ecommerce.platform.order.exception.OrderException;
import com.ecommerce.platform.order.service.ReturnService;
import com.jayway.jsonpath.JsonPath;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.Filter;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.Set;
import java.util.UUID;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Sending things back, for money or for another size. product-service is replaced; every test has its own customers and sellers. */
@SpringBootTest
class ReturnIntegrationTest extends AbstractIntegrationTest {

    private static final String[] SELLER = {"ORDER_READ", "ORDER_WRITE"};
    private static final String[] STAFF = {"ORDER_READ", "ORDER_WRITE", "ORDER_ALL"};

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private ReturnService returnService;
    @Value("${jwt.secret}") private String secret;
    @MockitoBean(name = "partyClient") private PartyClient partyClient;
    @MockitoBean(name = "productClient") private ProductClient productClient;
    private MockMvc mockMvc;
    private String ann;
    private String order;

    /** Ann has received two shirts in M for 20 each, and a lamp for 5. */
    @BeforeEach
    void setUp() throws Exception {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
        String id = UUID.randomUUID().toString().substring(0, 8);
        ann = "ANN-" + id;
        when(partyClient.findOwnSellers()).thenReturn(Set.of("S-" + id));
        when(productClient.reserve(any(), any(), any())).thenReturn(List.of(
                new ReservedLine("SHIRT", "Shirt", "SH", new BigDecimal("20.00"), "INR", 2, "S-" + id, "Shop", null, "M"),
                new ReservedLine("LAMP", "Lamp", "LA", new BigDecimal("5.00"), "INR", 1, "S-" + id, "Shop", null, null)));
        order = JsonPath.read(call("/checkout", """
                {"requestId":"R1","address":{"recipientName":"Ann Lee","phone":"98765 43210","line1":"1 Road","city":"Bengaluru","state":"Karnataka","postalCode":"560034","countryCode":"IN"},
                 "lines":[{"productReferenceId":"SHIRT","quantity":2,"expectedPrice":20}]}""", ann, "ORDER_PLACE").andReturn().getResponse().getContentAsString(), "$.data[0].referenceId");
        deliver(order);
    }

    private void deliver(String reference) throws Exception {
        for (String status : List.of("PACKED", "SHIPPED", "DELIVERED")) {
            int version = jdbc.queryForObject("SELECT version FROM orders.customer_order WHERE reference_id = ?", Integer.class, reference);
            call("/status", "{\"referenceId\":\"%s\",\"version\":%d,\"statusCode\":\"%s\"}".formatted(reference, version, status), "seller", SELLER).andExpect(status().isOk());
        }
    }

    private ResultActions call(String path, String body, String user, String... permissions) throws Exception {
        String token = Jwts.builder().subject(user + "@example.com").claim("userReferenceId", user).claim("roles", List.of("SOME_ROLE"))
                .claim("permissions", List.of(permissions)).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
        return mockMvc.perform(post("/api/v1/order" + path).header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions ask(String user, String reference, String kind, String lines) throws Exception {
        return call("/mine/return/create", "{\"orderReferenceId\":\"%s\",\"kindCode\":\"%s\",\"reasonCode\":\"TOO_SMALL\",\"lines\":[%s]}".formatted(reference, kind, lines), user, "ORDER_PLACE");
    }

    private static String shirts(int quantity, String newSize) {
        return "{\"productReferenceId\":\"SHIRT\",\"sizeCode\":\"M\",\"quantity\":" + quantity + (newSize == null ? "" : ",\"newSizeCode\":\"" + newSize + "\"") + "}";
    }

    private static final String LAMP = "{\"productReferenceId\":\"LAMP\",\"quantity\":1}";

    private String asked(String kind, String lines) throws Exception {
        return JsonPath.read(ask(ann, order, kind, lines).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.data.referenceId");
    }

    private ResultActions move(String reference, String status, String more) throws Exception {
        int version = jdbc.queryForObject("SELECT version FROM orders.return_request WHERE reference_id = ?", Integer.class, reference);
        return call("/return/status", "{\"referenceId\":\"%s\",\"version\":%d,\"statusCode\":\"%s\"%s}".formatted(reference, version, status, more), "seller", SELLER);
    }

    private String field(String column, String reference) {
        return jdbc.queryForObject("SELECT " + column + "::text FROM orders.return_request WHERE reference_id = ?", String.class, reference);
    }

    @Test
    void moneyBackForWhatWasSentBack() throws Exception {
        call("/mine/detail", "{\"referenceId\":\"" + order + "\"}", ann, "ORDER_PLACE").andExpect(jsonPath("$.data.returnableUntil").isNotEmpty())
                .andExpect(jsonPath("$.data.lines[0].returnable").value(2)).andExpect(jsonPath("$.data.customerUserReferenceId").isEmpty());
        String back = asked("RETURN", shirts(1, null) + "," + LAMP);
        call("/return/search", "{}", "seller", SELLER).andExpect(jsonPath("$.data.items[0].refundAmount").value(25.0)).andExpect(jsonPath("$.data.items[0].lines.length()").value(2));
        call("/stats", "{}", "seller", SELLER).andExpect(jsonPath("$.data.returnsWaiting").value(1)).andExpect(jsonPath("$.data.sales[0].amount").value(45.0));

        move(back, "COMPLETED", "").andExpect(status().isConflict());
        move(back, "APPROVED", "").andExpect(status().isOk());
        move(back, "RECEIVED", ",\"sellable\":true").andExpect(status().isOk()).andExpect(jsonPath("$.data.nextStatuses[0]").value("COMPLETED"));
        verify(productClient).takeBack(back, List.of(new Goods("SHIRT", "M", 1), new Goods("LAMP", null, 1)));
        assertEquals("false", field("restock_pending", back));
        call("/stats", "{}", "seller", SELLER).andExpect(jsonPath("$.data.sales[0].amount").value(20.0));
        call("/mine/return/cancel", "{\"referenceId\":\"" + back + "\"}", ann, "ORDER_PLACE").andExpect(status().isConflict());
        move(back, "COMPLETED", "").andExpect(status().isOk()).andExpect(jsonPath("$.data.events.length()").value(4));

        call("/customer/summary", "{\"userReferenceIds\":[\"" + ann + "\",\"NOBODY\"]}", "staff", STAFF).andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].orders").value(1)).andExpect(jsonPath("$.data[0].returns").value(1)).andExpect(jsonPath("$.data[0].spent[0].amount").value(20.0));
        call("/customer/summary", "{\"userReferenceIds\":[]}", "seller", SELLER).andExpect(status().isForbidden());
        jdbc.update("UPDATE orders.customer_order SET recipient_name = ?, phone = '+1 555 0100' WHERE reference_id = ?", "Zoe " + ann, order);
        for (String query : List.of("zoe " + ann.toLowerCase(), ann + "@example")) {
            call("/customer/search", "{\"query\":\"" + query + "\"}", "staff", STAFF).andExpect(jsonPath("$.data.length()").value(1)).andExpect(jsonPath("$.data[0].userReferenceId").value(ann));
        }
        call("/customer/search", "{\"query\":\"15550100\"}", "staff", STAFF).andExpect(jsonPath("$.data[0].userReferenceId").value(ann));
        call("/customer/search", "{\"query\":\"%\"}", "staff", STAFF).andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void nothingIsSentBackTwice() throws Exception {
        String first = asked("RETURN", shirts(1, null));
        ask(ann, order, "EXCHANGE", shirts(2, "L")).andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("Only 1 of Shirt can still be sent back."));
        asked("EXCHANGE", shirts(1, "L"));
        ask(ann, order, "RETURN", shirts(1, null)).andExpect(status().isConflict());
        call("/mine/return/cancel", "{\"referenceId\":\"" + first + "\"}", ann, "ORDER_PLACE").andExpect(status().isOk());
        asked("RETURN", shirts(1, null));
    }

    @Test
    void onlyDeliveredGoodsOfOnesOwnForThirtyDays() throws Exception {
        ask("BOB", order, "RETURN", LAMP).andExpect(status().isNotFound());
        ask(ann, order, "EXCHANGE", LAMP).andExpect(status().isBadRequest());
        ask(ann, order, "EXCHANGE", shirts(1, "M")).andExpect(status().isBadRequest());
        ask(ann, order, "RETURN", LAMP + "," + LAMP).andExpect(status().isBadRequest());
        jdbc.update("UPDATE orders.order_event SET created_at = created_at - INTERVAL '31 days' WHERE order_id = (SELECT id FROM orders.customer_order WHERE reference_id = ?)", order);
        ask(ann, order, "RETURN", LAMP).andExpect(status().isConflict());
        jdbc.update("UPDATE orders.customer_order SET status_code = 'SHIPPED' WHERE reference_id = ?", order);
        ask(ann, order, "RETURN", LAMP).andExpect(status().isConflict());
    }

    @Test
    void anExchangeSendsTheNewSizeForFreeAndItCanComeBackToo() throws Exception {
        String swap = asked("EXCHANGE", shirts(1, "L"));
        move(swap, "APPROVED", "").andExpect(status().isOk());
        verify(productClient).hold(swap, List.of(new Goods("SHIRT", "L", 1)));
        String replacement = JsonPath.read(move(swap, "COMPLETED", ",\"sellable\":false").andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.data.replacementOrderReferenceId");
        verify(productClient, never()).takeBack(any(), any());
        assertEquals("false", field("stock_held", swap));

        String own = "{\"referenceId\":\"" + replacement + "\"}";
        call("/mine/detail", own, ann, "ORDER_PLACE").andExpect(jsonPath("$.data.totalAmount").value(0)).andExpect(jsonPath("$.data.exchange").value(true))
                .andExpect(jsonPath("$.data.lines[0].sizeCode").value("L")).andExpect(jsonPath("$.data.nextStatuses.length()").value(1));
        call("/mine/cancel", own, ann, "ORDER_PLACE").andExpect(status().isConflict());

        deliver(replacement);
        // What was paid for the first shirt still counts.
        ask(ann, replacement, "RETURN", "{\"productReferenceId\":\"SHIRT\",\"sizeCode\":\"L\",\"quantity\":1}").andExpect(status().isOk()).andExpect(jsonPath("$.data.refundAmount").value(20.0));
    }

    @Test
    void whenTheNewSizeIsGoneTheExchangeStaysOpen() throws Exception {
        String swap = asked("EXCHANGE", shirts(1, "L"));
        doThrow(OrderException.conflict("There are not enough units of Shirt in size L left.")).when(productClient).hold(any(), any());
        move(swap, "APPROVED", "").andExpect(status().isConflict());
        verify(productClient).release(eq(swap), isNull());
        assertEquals("REQUESTED", field("status_code", swap));
        assertEquals("false", field("stock_held", swap));
        move(swap, "REJECTED", "").andExpect(status().isBadRequest());
        move(swap, "REJECTED", ",\"note\":\"L is sold out\"").andExpect(status().isOk());
    }

    @Test
    void whatProductServiceMissedIsDoneLater() throws Exception {
        String swap = asked("EXCHANGE", shirts(1, "L"));
        move(swap, "APPROVED", "").andExpect(status().isOk());
        doThrow(OrderException.unavailable("Down", null)).when(productClient).release(any(), any());
        call("/mine/return/cancel", "{\"referenceId\":\"" + swap + "\"}", ann, "ORDER_PLACE").andExpect(status().isOk());
        assertEquals("true", field("stock_held", swap));

        String back = asked("RETURN", LAMP);
        move(back, "APPROVED", "");
        doThrow(OrderException.unavailable("Down", null)).when(productClient).takeBack(any(), any());
        move(back, "RECEIVED", ",\"sellable\":true").andExpect(status().isOk());
        assertEquals("true", field("restock_pending", back));

        doNothing().when(productClient).release(any(), any());
        doNothing().when(productClient).takeBack(any(), any());
        returnService.finishLooseEnds();
        assertEquals("false", field("stock_held", swap));
        assertEquals("false", field("restock_pending", back));
    }

    @Test
    void activitiesSayWhoDidWhatAndPageWithoutGapsOrRepeats() throws Exception {
        asked("EXCHANGE", shirts(1, "L"));
        call("/activity/search", "{}", "staff", STAFF).andExpect(status().isForbidden());
        String organization = "\"organizationReferenceId\":\"S-" + ann.substring(4) + "\"";
        call("/activity/search", "{" + organization + "}", "admin", "ACTIVITY_READ").andExpect(jsonPath("$.data.items.length()").value(5))
                .andExpect(jsonPath("$.data.items[0].eventCode").value("EXCHANGE_REQUESTED")).andExpect(jsonPath("$.data.items[0].byCode").value("CUSTOMER"))
                .andExpect(jsonPath("$.data.items[0].actorName").value("Ann Lee")).andExpect(jsonPath("$.data.items[0].actorUserReferenceId").value(ann))
                .andExpect(jsonPath("$.data.items[1].actor").value("seller@example.com")).andExpect(jsonPath("$.data.items[1].byCode").value("ORGANIZATION"))
                .andExpect(jsonPath("$.data.items[4].subjectName").value("Lamp and 1 more"));
        call("/activity/search", "{\"actor\":\"" + ann + "@example.com\",\"kindCode\":\"ORDER\"}", "admin", "ACTIVITY_READ").andExpect(jsonPath("$.data.items.length()").value(1));

        // All at the same moment, which is when a page break by time alone loses some.
        jdbc.update("UPDATE orders.order_event SET created_at = '2026-01-01T10:00:00Z' WHERE order_id = (SELECT id FROM orders.customer_order WHERE reference_id = ?)", order);
        List<String> seen = new ArrayList<>();
        String after = "";
        for (boolean more = true; more; ) {
            String page = call("/activity/search", "{" + organization + ",\"size\":2" + after + "}", "admin", "ACTIVITY_READ").andReturn().getResponse().getContentAsString();
            seen.addAll(JsonPath.<List<String>>read(page, "$.data.items[*].key"));
            more = JsonPath.read(page, "$.data.more");
            after = ",\"before\":\"" + JsonPath.read(page, "$.data.items[-1].at") + "\",\"beforeKey\":\"" + JsonPath.read(page, "$.data.items[-1].key") + "\"";
        }
        assertEquals(5, seen.size());
        assertEquals(5, Set.copyOf(seen).size());
    }
}
