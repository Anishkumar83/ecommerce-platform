package com.ecommerce.platform.product;

import com.ecommerce.platform.product.client.PartyClient;
import com.ecommerce.platform.product.dto.response.SellerResponse;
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

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Real tokens, filters and database. Only party-service is replaced: here the caller is linked to seller S-MINE. */
@SpringBootTest(properties = "demo.seed.enabled=false")
class ProductIntegrationTest extends AbstractIntegrationTest {

    private static final String[] SELLER = {"PRODUCT_READ", "PRODUCT_WRITE"};
    private static final String[] STAFF = {"PRODUCT_READ", "PRODUCT_WRITE", "PRODUCT_ALL"};

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private JdbcTemplate jdbc;
    @Value("${jwt.secret}") private String secret;
    @MockitoBean(name = "partyClient") private PartyClient partyClient;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
        SellerResponse mine = new SellerResponse("S-MINE", "My Shop", true);
        when(partyClient.findSellers(any())).thenReturn(List.of(mine));
        when(partyClient.findSeller(any())).thenReturn(Optional.empty());
        when(partyClient.findSeller(eq("S-MINE"))).thenReturn(Optional.of(mine));

        jdbc.execute("TRUNCATE product.stock_movement, product.product, product.category, product.attribute RESTART IDENTITY CASCADE");
        jdbc.update("INSERT INTO product.category (reference_id, name) VALUES ('CAT-1', 'Audio')");
        jdbc.update("INSERT INTO product.product (reference_id, seller_party_reference_id, seller_name, category_id, sku, name, price, currency_code, stock_quantity) "
                + "SELECT 'P-OTHER', 'S-OTHER', 'Other Shop', id, 'SKU-1', 'Not mine', 10, 'USD', 3 FROM product.category");
    }

    private ResultActions call(String path, String body, String... permissions) throws Exception {
        String token = Jwts.builder().subject("tester").claim("userReferenceId", "USR-1").claim("roles", List.of("SOME_ROLE"))
                .claim("permissions", List.of(permissions)).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
        return mockMvc.perform(post("/api/v1/product" + path).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String product(String seller, String sku, String price) {
        return "{\"sellerPartyReferenceId\":\"" + seller + "\",\"categoryReferenceId\":\"CAT-1\",\"sku\":\"" + sku
                + "\",\"name\":\"Speaker\",\"price\":" + price + ",\"currencyCode\":\"USD\"}";
    }

    private String createMine() throws Exception {
        String json = call("/create", product("S-MINE", "SKU-1", "19.99"), SELLER).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.statusCode").value("DRAFT"))
                .andExpect(jsonPath("$.data.stockState").value("OUT")).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.data.referenceId");
    }

    @Test
    void permissionsAreRequired() throws Exception {
        mockMvc.perform(post("/api/v1/product/search")).andExpect(status().isUnauthorized());
        call("/search", "{}").andExpect(status().isForbidden());
        call("/create", product("S-MINE", "A", "1"), "PRODUCT_READ").andExpect(status().isForbidden());
        call("/category/save", "{\"name\":\"Mine\"}", SELLER).andExpect(status().isForbidden());
    }

    @Test
    void sellersReachTheirOwnProductsOnly() throws Exception {
        createMine();
        call("/search", "{\"sellerPartyReferenceId\":\"S-OTHER\"}", SELLER).andExpect(jsonPath("$.data.totalElements").value(0));
        call("/search", "{}", SELLER).andExpect(jsonPath("$.data.totalElements").value(1)).andExpect(jsonPath("$.data.content[0].sellerName").value("My Shop"));
        call("/stats", "{}", SELLER).andExpect(jsonPath("$.data.totalProducts").value(1)).andExpect(jsonPath("$.data.dailyStock.length()").value(30));
        call("/create", product("S-OTHER", "NEW", "5"), SELLER).andExpect(status().isForbidden());

        String other = "{\"referenceId\":\"P-OTHER\"}";
        call("/detail", other, SELLER).andExpect(status().isNotFound());
        call("/stock/history", other, SELLER).andExpect(status().isNotFound());
        call("/stock/adjust", "{\"referenceId\":\"P-OTHER\",\"quantityChange\":1,\"reasonCode\":\"RECEIVED\"}", SELLER).andExpect(status().isNotFound());
        call("/status", "{\"referenceId\":\"P-OTHER\",\"version\":0,\"statusCode\":\"ARCHIVED\"}", SELLER).andExpect(status().isNotFound());

        call("/search", "{}", STAFF).andExpect(jsonPath("$.data.totalElements").value(2));
        call("/detail", other, STAFF).andExpect(status().isOk());
    }

    @Test
    void aLoginLinkedToNoSellerSeesNothing() throws Exception {
        when(partyClient.findSellers(any())).thenReturn(List.of());
        call("/search", "{}", "PRODUCT_READ").andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(0));
        call("/stats", "{}", "PRODUCT_READ").andExpect(jsonPath("$.data.totalProducts").value(0));
    }

    @Test
    void editingChecksSkuPriceSellerAndVersion() throws Exception {
        String ref = createMine();
        call("/create", product("S-MINE", "sku-1", "5"), SELLER).andExpect(status().isConflict());
        call("/create", product("S-MINE", "SKU-2", "0"), SELLER).andExpect(status().isBadRequest());
        call("/create", product("S-MINE", "SKU-2", "1.999"), SELLER).andExpect(status().isBadRequest());

        String update = product("S-MINE", "SKU-1", "24.50").replaceFirst("\\{", "{\"referenceId\":\"" + ref + "\",\"version\":0,");
        call("/update", update, SELLER).andExpect(status().isOk()).andExpect(jsonPath("$.data.price").value(24.5)).andExpect(jsonPath("$.data.version").value(1));
        call("/update", update, SELLER).andExpect(status().isConflict());
        call("/update", update.replace("S-MINE", "S-OTHER"), SELLER).andExpect(status().isBadRequest());
    }

    @Test
    void onlyActiveSellersCanPublish() throws Exception {
        String ref = createMine();
        String publish = "{\"referenceId\":\"" + ref + "\",\"version\":0,\"statusCode\":\"ACTIVE\"}";
        when(partyClient.findSeller("S-MINE")).thenReturn(Optional.of(new SellerResponse("S-MINE", "My Shop", false)));
        call("/status", publish, SELLER).andExpect(status().isConflict());
        when(partyClient.findSeller("S-MINE")).thenReturn(Optional.of(new SellerResponse("S-MINE", "My Shop", true)));
        call("/status", publish, SELLER).andExpect(status().isOk()).andExpect(jsonPath("$.data.statusCode").value("ACTIVE"));
    }

    @Test
    void stockNeverDropsBelowZeroAndEveryChangeIsKept() throws Exception {
        String ref = createMine();
        String adjust = "{\"referenceId\":\"" + ref + "\",\"quantityChange\":%d,\"reasonCode\":\"%s\"}";
        call("/stock/adjust", adjust.formatted(10, "RECEIVED"), SELLER).andExpect(jsonPath("$.data.stockQuantity").value(10));
        call("/stock/adjust", adjust.formatted(-11, "SOLD"), SELLER).andExpect(status().isConflict());
        call("/stock/adjust", adjust.formatted(0, "CORRECTION"), SELLER).andExpect(status().isBadRequest());

        // Fifteen sales of one unit at the same moment, with only ten to sell.
        List<CompletableFuture<Integer>> sales = IntStream.range(0, 15).mapToObj(i -> CompletableFuture.supplyAsync(() -> {
            try {
                return call("/stock/adjust", adjust.formatted(-1, "SOLD"), SELLER).andReturn().getResponse().getStatus();
            } catch (Exception ex) {
                throw new IllegalStateException(ex);
            }
        })).toList();
        assertEquals(10, sales.stream().filter(s -> s.join() == 200).count());

        call("/detail", "{\"referenceId\":\"" + ref + "\"}", SELLER).andExpect(jsonPath("$.data.stockQuantity").value(0));
        call("/stock/history", "{\"referenceId\":\"" + ref + "\"}", SELLER).andExpect(jsonPath("$.data.totalElements").value(11))
                .andExpect(jsonPath("$.data.content[0].quantityAfter").value(0)).andExpect(jsonPath("$.data.content[10].quantityAfter").value(10));
        call("/stats", "{}", SELLER).andExpect(jsonPath("$.data.dailyStock[29].stockIn").value(10)).andExpect(jsonPath("$.data.dailyStock[29].stockOut").value(10));
    }

    @Test
    void categoriesHaveUniqueNamesAndCannotBeUsedOnceRetired() throws Exception {
        call("/category/save", "{\"name\":\"audio\"}", STAFF).andExpect(status().isConflict());
        call("/category/save", "{\"name\":\"Home\",\"sortOrder\":2}", STAFF).andExpect(status().isOk()).andExpect(jsonPath("$.data.productCount").value(0));
        call("/category/save", "{\"referenceId\":\"CAT-1\",\"version\":0,\"name\":\"Audio\",\"activeCode\":\"INACTV\"}", STAFF).andExpect(status().isOk());
        call("/category/list", "{}", SELLER).andExpect(jsonPath("$.data.length()").value(2));
        call("/create", product("S-MINE", "SKU-9", "5"), SELLER).andExpect(status().isBadRequest());
    }
}
