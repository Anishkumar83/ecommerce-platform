package com.ecommerce.platform.product;

import com.ecommerce.platform.product.client.PartyClient;
import com.ecommerce.platform.product.client.PincodeClient;
import com.ecommerce.platform.product.constants.IndianStates;
import com.ecommerce.platform.product.domain.Pincode;
import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.ecommerce.platform.product.service.PincodeServiceImpl;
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

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** PIN codes, and where sellers deliver. India Post is replaced; the master is the real one. */
@SpringBootTest
class DeliveryIntegrationTest extends AbstractIntegrationTest {

    private static final String BENGALURU = "560034";
    private static final String CHENNAI = "600001";
    private static final String MYSURU = "570001";

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private PincodeServiceImpl pincodeService;
    @Value("${jwt.secret}") private String secret;
    @MockitoBean(name = "partyClient") private PartyClient partyClient;
    @MockitoBean(name = "pincodeClient") private PincodeClient pincodeClient;
    private MockMvc mockMvc;
    private String product;
    private String seller;

    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
        String id = UUID.randomUUID().toString().substring(0, 8);
        product = "P-" + id;
        seller = "S-" + id;
        jdbc.update("INSERT INTO product.category (reference_id, name) VALUES (?, ?)", "C-" + id, "Shelf " + id);
        jdbc.update("INSERT INTO product.product (reference_id, seller_party_reference_id, seller_name, category_id, name, sku, price, currency_code, stock_quantity, status_code) "
                + "SELECT ?, ?, 'Test Shop', id, 'Lamp', 'LAMP', 10, 'INR', 3, 'ACTIVE' FROM product.category WHERE reference_id = ?", product, seller, "C-" + id);
        when(partyClient.findSeller(seller)).thenReturn(Optional.of(new SellerResponse(seller, "Test Shop", true)));
        when(partyClient.findActiveSellers()).thenReturn(Set.of(seller));
        jdbc.update("UPDATE product.pincode SET checked_at = NULL");
        pincodeService.setPausedUntil(Instant.MIN);
    }

    private ResultActions shop(String path, String body) throws Exception {
        return mockMvc.perform(post("/api/v1/shop" + path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions lookUp(String pincode) throws Exception {
        return shop("/pincode", "{\"pincode\":\"" + pincode + "\"}");
    }

    private ResultActions call(String path, String body, String... permissions) throws Exception {
        String token = Jwts.builder().subject("someone").claim("userReferenceId", "U-1").claim("roles", List.of("SOME_ROLE"))
                .claim("permissions", List.of(permissions)).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
        return mockMvc.perform(post("/api/v1/product" + path).header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions save(String version, boolean allIndia, String states, String also, String never) throws Exception {
        return call("/delivery/save", "{\"sellerPartyReferenceId\":\"%s\",\"version\":%s,\"allIndia\":%b,\"states\":[%s],\"alsoPincodes\":[%s],\"neverPincodes\":[%s]}"
                .formatted(seller, version, allIndia, states, also, never), "PRODUCT_READ", "PRODUCT_WRITE");
    }

    private void goesTo(String pincode, boolean expected) throws Exception {
        shop("/delivery", "{\"pincode\":\"%s\",\"productReferenceIds\":[\"%s\"]}".formatted(pincode, product)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.undeliverable.length()").value(expected ? 0 : 1));
    }

    @Test
    void indiaPostIsAskedFirstAndItsAnswerKept() throws Exception {
        when(pincodeClient.find(CHENNAI)).thenReturn(Optional.of(new Pincode(CHENNAI, "Chennai", "Kerala", List.of("New area"), Instant.now())));
        lookUp(CHENNAI).andExpect(status().isOk()).andExpect(jsonPath("$.data.areas[0]").value("New area"))
                .andExpect(jsonPath("$.data.state").value("Tamil Nadu"));
        lookUp(CHENNAI).andExpect(jsonPath("$.data.areas[0]").value("New area"));
        verify(pincodeClient, times(1)).find(CHENNAI);
    }

    @Test
    void theMasterAnswersWhenIndiaPostDoesNot() throws Exception {
        when(pincodeClient.find(any())).thenThrow(new IllegalStateException("Down"));
        lookUp(BENGALURU).andExpect(status().isOk()).andExpect(jsonPath("$.data.city").value("Bengaluru")).andExpect(jsonPath("$.data.state").value("Karnataka"))
                .andExpect(jsonPath("$.data.areas").isNotEmpty());
        lookUp(CHENNAI).andExpect(status().isOk());
        verify(pincodeClient, times(1)).find(any()); // Nobody waits for it a second time.
        lookUp("999999").andExpect(status().isBadGateway());
    }

    @Test
    void whatNobodyKnowsDoesNotExist() throws Exception {
        when(pincodeClient.find(any())).thenReturn(Optional.empty());
        lookUp("999999").andExpect(status().isNotFound());
        lookUp("012345").andExpect(status().isBadRequest());
        lookUp(BENGALURU).andExpect(status().isOk());
    }

    @Test
    void everywhereUntilTheSellerSaysOtherwise() throws Exception {
        goesTo(CHENNAI, true);
        call("/delivery/detail", "{\"sellerPartyReferenceId\":\"" + seller + "\"}", "PRODUCT_READ").andExpect(jsonPath("$.data.allIndia").value(true))
                .andExpect(jsonPath("$.data.version").isEmpty());
        verify(pincodeClient, never()).find(any());
    }

    @Test
    void theMostPreciseRuleWins() throws Exception {
        save("null", false, "\"Karnataka\"", "\"600001\"", "\"5700\"").andExpect(status().isOk()).andExpect(jsonPath("$.data.version").value(0))
                .andExpect(jsonPath("$.data.states[0]").value("Karnataka")).andExpect(jsonPath("$.data.neverPincodes[0]").value("5700"));
        goesTo(BENGALURU, true);
        goesTo(MYSURU, false);
        goesTo(CHENNAI, true);
        goesTo("600002", false);

        save("0", true, "\"Tamil Nadu\"", "", "").andExpect(status().isOk());
        goesTo(CHENNAI, false);
        goesTo(MYSURU, true);
    }

    @Test
    void settingsAreCheckedAndNotOverwritten() throws Exception {
        save("null", false, "", "", "").andExpect(status().isBadRequest());
        save("null", false, "\"Atlantis\"", "", "").andExpect(status().isBadRequest());
        save("null", true, "\"" + String.join("\",\"", IndianStates.ALL) + "\"", "", "").andExpect(status().isBadRequest());
        save("null", true, "", "\"560\"", "\"560\"").andExpect(status().isBadRequest());
        save("null", true, "", "", "").andExpect(status().isOk());
        save("null", true, "", "", "\"56\"").andExpect(status().isConflict());
        goesTo(BENGALURU, true);
        when(partyClient.findSeller(seller)).thenReturn(Optional.empty());
        save("0", true, "", "", "\"56\"").andExpect(status().isForbidden());
        call("/delivery/detail", "{\"sellerPartyReferenceId\":\"" + seller + "\"}", "PRODUCT_READ").andExpect(status().isForbidden());
    }

    @Test
    void nothingIsReservedForAPlaceTheSellerDoesNotServe() throws Exception {
        save("null", false, "\"Karnataka\"", "", "").andExpect(status().isOk());
        String order = "{\"sourceReference\":\"CHK-" + product + "\",\"pincode\":\"%s\",\"lines\":[{\"productReferenceId\":\"" + product + "\",\"quantity\":1,\"expectedPrice\":10}]}";
        String[] service = {"PRODUCT_READ", "PRODUCT_WRITE", "PRODUCT_ALL"};
        call("/stock/reserve", order.formatted(CHENNAI), service).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Lamp cannot be delivered to Chennai 600001. Remove it from your bag or choose another address."));
        assertEquals(3, jdbc.queryForObject("SELECT stock_quantity FROM product.product WHERE reference_id = ?", Integer.class, product));
        call("/stock/reserve", order.formatted(BENGALURU), service).andExpect(status().isOk());
    }
}
