package com.ecommerce.platform.product;

import com.ecommerce.platform.product.client.PartyClient;
import com.ecommerce.platform.product.dto.response.SellerResponse;
import com.jayway.jsonpath.JsonPath;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.Filter;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.Optional;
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
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Who a product is made for, and stock per size, from the category to the order. Every test has its own categories and seller. */
@SpringBootTest(properties = "demo.seed.enabled=false")
class SizesIntegrationTest extends AbstractIntegrationTest {

    private static final String[] SELLER = {"PRODUCT_READ", "PRODUCT_WRITE"};
    private static final String[] STAFF = {"PRODUCT_READ", "PRODUCT_WRITE", "PRODUCT_ALL"};

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private JdbcTemplate jdbc;
    @Value("${jwt.secret}") private String secret;
    @MockitoBean(name = "partyClient") private PartyClient partyClient;
    private MockMvc mockMvc;
    private String id;
    private int skus;

    /** Men (clothes, for men) with Shirts, and Shoes, where the seller says who they are for. */
    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
        id = UUID.randomUUID().toString().substring(0, 8);
        when(partyClient.findSellers(any())).thenReturn(List.of(new SellerResponse("S-" + id, "Shop", true)));
        when(partyClient.findSeller(any())).thenReturn(Optional.of(new SellerResponse("S-" + id, "Shop", true)));
        when(partyClient.findActiveSellers()).thenReturn(Set.of("S-" + id));
        jdbc.update("INSERT INTO product.category (reference_id, name, audience_code, size_scale_code) VALUES (?, ?, 'MEN', 'CLOTHES'), (?, ?, 'CHOOSE', 'SHOES')",
                "MEN-" + id, "Men " + id, "SHOES-" + id, "Shoes " + id);
        jdbc.update("INSERT INTO product.category (reference_id, name, parent_id) SELECT ?, 'Shirts', id FROM product.category WHERE reference_id = ?", "SHIRTS-" + id, "MEN-" + id);
    }

    private ResultActions call(String path, String body, String... permissions) throws Exception {
        String token = Jwts.builder().subject("someone").claim("userReferenceId", "U-1").claim("roles", List.of("SOME_ROLE"))
                .claim("permissions", List.of(permissions)).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
        return mockMvc.perform(post("/api/v1/product" + path).header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions shop(String path, String body) throws Exception {
        return mockMvc.perform(post("/api/v1/shop" + path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String body(String reference, String category, String audience, String sizes) {
        String existing = reference == null ? "\"sku\":\"K" + skus++ + "\"" : "\"sku\":\"" + sku(reference) + "\",\"referenceId\":\"" + reference + "\",\"version\":" + version(reference);
        return "{%s,\"sellerPartyReferenceId\":\"S-%s\",\"categoryReferenceId\":\"%s-%s\",\"name\":\"Thing\",\"price\":10,\"currencyCode\":\"INR\",\"audienceCode\":%s,\"sizeCodes\":%s}"
                .formatted(existing, id, category, id, audience, sizes);
    }

    private String create(String category, String audience, String sizes) throws Exception {
        return JsonPath.read(call("/create", body(null, category, audience, sizes), SELLER).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.data.referenceId");
    }

    private ResultActions publish(String reference) throws Exception {
        return call("/status", "{\"referenceId\":\"" + reference + "\",\"version\":" + version(reference) + ",\"statusCode\":\"ACTIVE\"}", SELLER);
    }

    private ResultActions stock(String reference, String size, int change) throws Exception {
        return call("/stock/adjust", "{\"referenceId\":\"%s\",\"sizeCode\":%s,\"quantityChange\":%d,\"reasonCode\":\"RECEIVED\"}"
                .formatted(reference, size == null ? "null" : "\"" + size + "\"", change), SELLER);
    }

    private ResultActions reserve(String checkout, String reference, String size, int quantity) throws Exception {
        return call("/stock/reserve", "{\"sourceReference\":\"%s\",\"lines\":[{\"productReferenceId\":\"%s\",\"sizeCode\":%s,\"quantity\":%d,\"expectedPrice\":10}]}"
                .formatted(checkout + id, reference, size == null ? "null" : "\"" + size + "\"", quantity), STAFF);
    }

    private ResultActions release(String checkout) throws Exception {
        return call("/stock/release", "{\"sourceReference\":\"" + checkout + id + "\"}", STAFF);
    }

    private long version(String reference) {
        return jdbc.queryForObject("SELECT version FROM product.product WHERE reference_id = ?", Long.class, reference);
    }

    private String sku(String reference) {
        return jdbc.queryForObject("SELECT sku FROM product.product WHERE reference_id = ?", String.class, reference);
    }

    /** Such as "M1 L3 =4": units per size, and what the product as a whole says. */
    private String counted(String reference) {
        return jdbc.queryForObject("SELECT COALESCE(string_agg(s.size_code || s.stock_quantity, ' ' ORDER BY s.sort_order), '') || ' =' || p.stock_quantity "
                + "FROM product.product p LEFT JOIN product.product_size s ON s.product_id = p.id WHERE p.reference_id = ? GROUP BY p.id", String.class, reference);
    }

    @Test
    void aCategorySaysWhoItIsForAndWhichSizesThereAre() throws Exception {
        String shirt = create("SHIRTS", "\"WOMEN\"", "[\"L\",\"S\"]");
        call("/detail", "{\"referenceId\":\"" + shirt + "\"}", SELLER).andExpect(jsonPath("$.data.audienceCode").value("MEN"))
                .andExpect(jsonPath("$.data.sizes[0].sizeCode").value("S")).andExpect(jsonPath("$.data.sizes[1].sizeCode").value("L"));
        call("/create", body(null, "SHIRTS", "null", "[\"42\"]"), SELLER).andExpect(status().isBadRequest());
        call("/category/list", "{}", SELLER).andExpect(jsonPath("$.data[?(@.referenceId=='SHIRTS-" + id + "')].productSizes.length()").value(7));

        String shoe = create("SHOES", "null", "null");
        publish(shoe).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Choose who it is made for before putting this product on sale."));
        call("/update", body(shoe, "SHOES", "\"UNISEX\"", "null"), SELLER).andExpect(status().isOk());
        publish(shoe).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Choose the sizes before putting this product on sale."));
        call("/update", body(shoe, "SHOES", "null", "[\"41\"]"), SELLER).andExpect(jsonPath("$.data.audienceCode").value("UNISEX"));
        publish(shoe).andExpect(status().isOk());
        call("/update", body(shoe, "SHOES", "null", "[\"41\",\"40\",\"36\",\"39\"]"), SELLER).andExpect(status().isOk());
        assertEquals("360 390 400 410 =0", counted(shoe));
    }

    @Test
    void everySizeHasItsOwnStock() throws Exception {
        String shirt = create("SHIRTS", "null", "[\"M\",\"L\"]");
        stock(shirt, null, 5).andExpect(status().isBadRequest());
        stock(shirt, "XL", 5).andExpect(status().isBadRequest());
        stock(shirt, "M", 1).andExpect(status().isOk());
        stock(shirt, "L", 3).andExpect(jsonPath("$.data.stockQuantity").value(4));
        stock(shirt, "M", -2).andExpect(status().isConflict());
        assertEquals("M1 L3 =4", counted(shirt));

        call("/update", body(shirt, "SHIRTS", "null", "[\"L\"]"), SELLER).andExpect(status().isConflict());
        call("/update", body(shirt, "SHOES", "\"MEN\"", "null"), SELLER).andExpect(status().isBadRequest());
        call("/update", body(shirt, "SHIRTS", "null", "null"), SELLER).andExpect(status().isOk());
        assertEquals("M1 L3 =4", counted(shirt));
        stock(shirt, "M", -1);
        call("/update", body(shirt, "SHIRTS", "null", "[\"L\",\"XL\"]"), SELLER).andExpect(status().isOk());
        assertEquals("L3 XL0 =3", counted(shirt));
    }

    @Test
    void theLastOneOfASizeIsSoldOnceAndComesBackToThatSize() throws Exception {
        String shirt = create("SHIRTS", "null", "[\"M\",\"L\"]");
        stock(shirt, "M", 1);
        stock(shirt, "L", 3);
        publish(shirt).andExpect(status().isOk());
        shop("/products/detail", "{\"referenceId\":\"" + shirt + "\"}").andExpect(jsonPath("$.data.sizes[0].onlyLeft").value(1))
                .andExpect(jsonPath("$.data.sizes[0].stockQuantity").doesNotExist());

        reserve("A", shirt, null, 1).andExpect(status().isConflict());
        reserve("A", shirt, "XXL", 1).andExpect(status().isConflict());
        reserve("A", shirt, "M", 1).andExpect(status().isOk()).andExpect(jsonPath("$.data[0].sizeCode").value("M"));
        // Three L are left, but none of them helps somebody who needs M.
        reserve("B", shirt, "M", 1).andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("There are not enough units of Thing in size M left. Check your bag and try again."));
        assertEquals("M0 L3 =3", counted(shirt));
        release("A").andExpect(status().isOk());
        release("A").andExpect(status().isOk());
        assertEquals("M1 L3 =4", counted(shirt));
    }

    @Test
    void unitsComeBackEvenWhenTheSizesHaveChangedSince() throws Exception {
        String shirt = create("SHIRTS", "null", "[]");
        stock(shirt, null, 1).andExpect(status().isOk());
        jdbc.update("UPDATE product.product SET status_code = 'ACTIVE' WHERE reference_id = ?", shirt);
        reserve("OLD", shirt, null, 1).andExpect(status().isOk());
        call("/update", body(shirt, "SHIRTS", "null", "[\"M\"]"), SELLER).andExpect(status().isOk());
        stock(shirt, "M", 1);
        reserve("NEW", shirt, "M", 1).andExpect(status().isOk());
        call("/update", body(shirt, "SHIRTS", "null", "[\"L\"]"), SELLER).andExpect(status().isOk());
        for (int i = 0; i < 2; i++) {
            release("OLD").andExpect(status().isOk());
            release("NEW").andExpect(status().isOk());
        }
        assertEquals("L2 =2", counted(shirt));
    }

    @Test
    void returnedGoodsAreCountedOnceAndApartFromTheirReplacement() throws Exception {
        String shirt = create("SHIRTS", "null", "[\"M\",\"L\"]");
        stock(shirt, "L", 2);
        publish(shirt).andExpect(status().isOk());
        String take = "{\"sourceReference\":\"RET%s\",\"lines\":[{\"productReferenceId\":\"%s\",\"sizeCode\":\"%s\",\"quantity\":1}]}";
        call("/stock/reserve", take.formatted(id, shirt, "L"), STAFF).andExpect(status().isOk());
        call("/stock/return", take.formatted(id, shirt, "M"), SELLER).andExpect(status().isForbidden());
        for (int i = 0; i < 2; i++) {
            call("/stock/return", take.formatted(id, shirt, "M"), STAFF).andExpect(status().isOk());
        }
        assertEquals("M1 L1 =2", counted(shirt));
        call("/stock/release", "{\"sourceReference\":\"RET" + id + "\"}", STAFF).andExpect(status().isOk());
        assertEquals("M1 L2 =3", counted(shirt));
    }

    @Test
    void stockWithoutASizeHasToBeCountedAgainFirst() throws Exception {
        String shirt = create("SHIRTS", "null", "null");
        stock(shirt, null, 5).andExpect(status().isOk());
        call("/update", body(shirt, "SHIRTS", "null", "[\"M\"]"), SELLER).andExpect(status().isConflict());
        stock(shirt, null, -5);
        call("/update", body(shirt, "SHIRTS", "null", "[\"M\"]"), SELLER).andExpect(status().isOk());
    }

    @Test
    void customersFilterByAudienceAndSize() throws Exception {
        String shirt = create("SHIRTS", "null", "[\"M\"]");
        String[] shoes = {create("SHOES", "\"MEN\"", "[\"41\",\"42\"]"), create("SHOES", "\"WOMEN\"", "[\"38\"]"), create("SHOES", "\"UNISEX\"", "[\"41\"]")};
        stock(shoes[0], "42", 2);
        stock(shoes[1], "38", 2);
        stock(shoes[2], "41", 2);
        stock(shirt, "M", 1);
        for (String each : List.of(shirt, shoes[0], shoes[1], shoes[2])) {
            publish(each).andExpect(status().isOk());
        }
        String search = "{\"categoryReferenceId\":\"SHOES-" + id + "\",\"optionReferenceIds\":%s}";
        shop("/products/search", search.formatted("[\"AUDIENCE-MEN\"]")).andExpect(jsonPath("$.data.totalElements").value(2));
        shop("/products/search", search.formatted("[\"AUDIENCE-UNISEX\"]")).andExpect(jsonPath("$.data.totalElements").value(1));
        // The men's shoe comes in 41 too, but that size is sold out.
        shop("/products/search", search.formatted("[\"SIZE-41\"]")).andExpect(jsonPath("$.data.totalElements").value(1));
        shop("/products/filters", search.formatted("[\"AUDIENCE-MEN\"]"))
                .andExpect(jsonPath("$.data.attributes[0].options[?(@.referenceId=='AUDIENCE-WOMEN')].count").value(2))
                .andExpect(jsonPath("$.data.attributes[0].options[?(@.referenceId=='AUDIENCE-MEN')].count").value(2))
                .andExpect(jsonPath("$.data.attributes[1].options.length()").value(2))
                .andExpect(jsonPath("$.data.attributes[1].options[0].referenceId").value("SIZE-41"));
        String men = "$.data[?(@.referenceId=='MEN-" + id + "')]";
        shop("/categories", "{}").andExpect(jsonPath(men + ".audienceCode").value("MEN")).andExpect(jsonPath(men + ".related[0].count").value(2));
    }

    @Test
    void decidingWhoACategoryIsForCoversTheProductsInIt() throws Exception {
        String shoe = create("SHOES", "\"UNISEX\"", "null");
        call("/category/save", "{\"referenceId\":\"SHOES-%s\",\"version\":0,\"name\":\"Shoes %s\",\"audienceCode\":\"WOMEN\"}".formatted(id, id), STAFF)
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.sizeScaleCode").value("SHOES"));
        call("/detail", "{\"referenceId\":\"" + shoe + "\"}", SELLER).andExpect(jsonPath("$.data.audienceCode").value("WOMEN"));
    }

    @Test
    void changesToAProductAreRemembered() throws Exception {
        String shirt = create("SHIRTS", "null", "[\"M\"]");
        stock(shirt, "M", 2);
        publish(shirt).andExpect(status().isOk());
        reserve("A", shirt, "M", 1).andExpect(status().isOk());
        call("/update", body(shirt, "SHIRTS", "null", "null").replace("\"price\":10", "\"price\":8.5"), SELLER).andExpect(status().isOk());
        call("/update", body(shirt, "SHIRTS", "null", "null").replace("\"price\":10", "\"price\":8.50"), SELLER).andExpect(status().isOk());
        call("/activity/search", "{}", STAFF).andExpect(status().isForbidden());
        String events = "$.data.items[%d].eventCode";
        call("/activity/search", "{\"organizationReferenceId\":\"S-" + id + "\"}", "ACTIVITY_READ").andExpect(jsonPath("$.data.items.length()").value(5))
                .andExpect(jsonPath(events, 0).value("UPDATED")).andExpect(jsonPath(events, 1).value("PRICE_CHANGED")).andExpect(jsonPath("$.data.items[1].detail").value("10.00 INR → 8.50 INR"))
                .andExpect(jsonPath(events, 2).value("PUT_ON_SALE")).andExpect(jsonPath(events, 3).value("STOCK_RECEIVED")).andExpect(jsonPath("$.data.items[3].detail").value("+2 in M"))
                .andExpect(jsonPath(events, 4).value("CREATED")).andExpect(jsonPath("$.data.items[4].actor").value("someone"));
    }
}
