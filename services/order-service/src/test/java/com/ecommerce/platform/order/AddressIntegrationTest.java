package com.ecommerce.platform.order;

import com.jayway.jsonpath.JsonPath;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.Filter;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.DefaultMockMvcBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The address book. Every test has its own customers. */
@SpringBootTest
class AddressIntegrationTest extends AbstractIntegrationTest {

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Value("${jwt.secret}") private String secret;
    private MockMvc mockMvc;
    private final String ann = "ANN-" + UUID.randomUUID();
    private final String bob = "BOB-" + UUID.randomUUID();

    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
    }

    private ResultActions call(String path, String body, String user, String... permissions) throws Exception {
        String token = Jwts.builder().subject(user + "@example.com").claim("userReferenceId", user).claim("roles", List.of("SOME_ROLE"))
                .claim("permissions", List.of(permissions)).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
        return mockMvc.perform(post("/api/v1/order/mine/address" + path).header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions save(String user, String known, String street, boolean preferred) throws Exception {
        return call("/save", """
                {%s"preferred":%b,"address":{"recipientName":" Ann Lee ","phone":"98765 43210","line1":"%s","line2":" ","city":"Bengaluru","state":"Karnataka","postalCode":"560034","countryCode":"IN"}}"""
                .formatted(known, preferred, street), user, "ORDER_PLACE");
    }

    private String referenceOf(String user, String street) throws Exception {
        List<String> found = JsonPath.read(call("/list", "{}", user, "ORDER_PLACE").andReturn().getResponse().getContentAsString(), "$.data[?(@.address.line1 == '" + street + "')].referenceId");
        return found.getFirst();
    }

    @Test
    void oneAddressIsAlwaysPreferred() throws Exception {
        call("/list", "{}", ann, "ORDER_PLACE").andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(0));
        save(ann, "", "1 Road", false).andExpect(status().isOk()).andExpect(jsonPath("$.data[0].preferred").value(true))
                .andExpect(jsonPath("$.data[0].address.recipientName").value("Ann Lee")).andExpect(jsonPath("$.data[0].address.line2").isEmpty());
        save(ann, "", "2 Road", false).andExpect(jsonPath("$.data[0].address.line1").value("1 Road")).andExpect(jsonPath("$.data[1].preferred").value(false));
        save(ann, "", "3 Road", true).andExpect(jsonPath("$.data[0].address.line1").value("3 Road")).andExpect(jsonPath("$.data[1].preferred").value(false));
        call("/delete", "{\"referenceId\":\"" + referenceOf(ann, "3 Road") + "\"}", ann, "ORDER_PLACE").andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].address.line1").value("2 Road")).andExpect(jsonPath("$.data[0].preferred").value(true));
    }

    @Test
    void changingNeedsTheLatestVersion() throws Exception {
        save(ann, "", "1 Road", true);
        String known = "\"referenceId\":\"" + referenceOf(ann, "1 Road") + "\",\"version\":";
        save(ann, known + "0,", "9 Road", false).andExpect(status().isConflict());
        save(ann, known + "1,", "9 Road", false).andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].address.line1").value("9 Road")).andExpect(jsonPath("$.data[0].preferred").value(true));
    }

    @Test
    void nobodyReachesTheAddressOfSomebodyElse() throws Exception {
        save(ann, "", "1 Road", true);
        String reference = referenceOf(ann, "1 Road");
        call("/list", "{}", bob, "ORDER_PLACE").andExpect(jsonPath("$.data.length()").value(0));
        save(bob, "\"referenceId\":\"" + reference + "\",\"version\":1,", "Mine now", true).andExpect(status().isNotFound());
        call("/delete", "{\"referenceId\":\"" + reference + "\"}", bob, "ORDER_PLACE").andExpect(status().isNotFound());
        call("/list", "{}", ann, "ORDER_READ").andExpect(status().isForbidden());
        call("/list", "{}", ann, "ORDER_PLACE").andExpect(jsonPath("$.data[0].address.line1").value("1 Road"));
    }

    @Test
    void keepsTenAndNoDoubles() throws Exception {
        for (int i = 1; i <= 10; i++) {
            save(ann, "", i + " Road", false).andExpect(status().isOk());
        }
        save(ann, "", "4 Road", false).andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(10));
        save(ann, "", "11 Road", false).andExpect(status().isConflict());
        call("/save", "{\"address\":{\"recipientName\":\"Ann\"}}", ann, "ORDER_PLACE").andExpect(status().isBadRequest());
    }
}
