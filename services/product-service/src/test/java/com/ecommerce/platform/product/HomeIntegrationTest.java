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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.DefaultMockMvcBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The front page that staff put together, and prices that are lower for a while. */
@SpringBootTest(properties = "demo.seed.enabled=false")
class HomeIntegrationTest extends AbstractIntegrationTest {

    private static final String[] SELLER = {"PRODUCT_READ", "PRODUCT_WRITE"};
    private static final String[] STAFF = {"PRODUCT_READ", "PRODUCT_WRITE", "PRODUCT_ALL"};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0, 0, 0};

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private JdbcTemplate jdbc;
    @Value("${jwt.secret}") private String secret;
    @MockitoBean(name = "partyClient") private PartyClient partyClient;
    private MockMvc mockMvc;
    private String id;

    /** Lamp for 10, chair for 20 and a desk for 30, all on sale. */
    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
        id = UUID.randomUUID().toString().substring(0, 8);
        SellerResponse seller = new SellerResponse("S-" + id, "Shop", true);
        when(partyClient.findSellers(any())).thenReturn(List.of(seller));
        when(partyClient.findSeller(any())).thenReturn(Optional.of(seller));
        when(partyClient.findActiveSellers()).thenReturn(Set.of("S-" + id));
        jdbc.update("DELETE FROM product.home_section");
        jdbc.update("INSERT INTO product.category (reference_id, name) VALUES (?, ?)", "C-" + id, "Home " + id);
        for (Object[] p : new Object[][]{{"LAMP", 10}, {"CHAIR", 20}, {"DESK", 30}}) {
            jdbc.update("INSERT INTO product.product (reference_id, seller_party_reference_id, seller_name, category_id, name, sku, price, currency_code, stock_quantity, status_code) "
                    + "SELECT ?, ?, 'Shop', id, ?, ?, ?, 'INR', 50, 'ACTIVE' FROM product.category WHERE reference_id = ?", p[0] + "-" + id, "S-" + id, p[0], p[0], p[1], "C-" + id);
        }
    }

    private String token(String... permissions) {
        return "Bearer " + Jwts.builder().subject("someone").claim("userReferenceId", "U-1").claim("roles", List.of("SOME_ROLE"))
                .claim("permissions", List.of(permissions)).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
    }

    private ResultActions call(String path, String body, String... permissions) throws Exception {
        return mockMvc.perform(post("/api/v1/product" + path).header("Authorization", token(permissions)).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions shop(String path, String body) throws Exception {
        return mockMvc.perform(post("/api/v1/shop" + path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions upload(byte[] file, String... permissions) throws Exception {
        return mockMvc.perform(multipart("/api/v1/product/home/image").file(new MockMultipartFile("file", "x.png", "image/png", file)).header("Authorization", token(permissions)));
    }

    private String save(String kind, String title, String content) throws Exception {
        return JsonPath.read(call("/home/save", "{\"kindCode\":\"%s\",\"title\":\"%s\",\"content\":%s}".formatted(kind, title, content), STAFF)
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.data.referenceId");
    }

    private ResultActions deal(String product, String price, Instant from, Instant to) throws Exception {
        long version = jdbc.queryForObject("SELECT version FROM product.product WHERE reference_id = ?", Long.class, product + "-" + id);
        return call("/deal/save", "{\"referenceId\":\"%s-%s\",\"version\":%d,\"price\":%s,\"startsAt\":%s,\"endsAt\":\"%s\"}"
                .formatted(product, id, version, price, from == null ? "null" : "\"" + from + "\"", to), STAFF);
    }

    private ResultActions reserve(String checkout, String product, String price) throws Exception {
        return call("/stock/reserve", "{\"sourceReference\":\"%s\",\"lines\":[{\"productReferenceId\":\"%s-%s\",\"quantity\":1,\"expectedPrice\":%s}]}".formatted(checkout + id, product, id, price), STAFF);
    }

    private static Instant in(int hours) {
        return Instant.now().plusSeconds(hours * 3600L);
    }

    @Test
    void bannersAreUploadedPlacedAndShown() throws Exception {
        upload(PNG, SELLER).andExpect(status().isForbidden());
        upload("<svg onload=alert(1)>".getBytes(StandardCharsets.UTF_8), STAFF).andExpect(status().isBadRequest());
        String picture = JsonPath.read(upload(PNG, STAFF).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.data");
        mockMvc.perform(get("/api/v1/shop/images/" + picture)).andExpect(status().isOk());

        String banner = "{\"height\":%d,\"width\":\"FULL\",\"seconds\":4.5,\"cards\":[{\"imageReferenceId\":\"%s\",\"headline\":\"Hello\",\"linkType\":%s,\"linkTarget\":\"x\"}]}";
        String body = "{\"kindCode\":\"BANNERS\",\"content\":%s}";
        call("/home/save", body.formatted(banner.formatted(500, picture, "null")), SELLER).andExpect(status().isForbidden());
        call("/home/save", body.formatted(banner.formatted(50, picture, "null")), STAFF).andExpect(status().isBadRequest());
        call("/home/save", body.formatted(banner.formatted(500, "GONE", "null")), STAFF).andExpect(status().isBadRequest());
        call("/home/save", body.formatted(banner.formatted(500, picture, "\"https://elsewhere.example\"")), STAFF).andExpect(status().isBadRequest());
        String first = save("BANNERS", "", banner.formatted(500, picture, "\"SEARCH\""));
        String second = save("PRODUCTS", "New", "{\"source\":\"NEWEST\",\"count\":2}");
        shop("/home", "{}").andExpect(jsonPath("$.data.length()").value(2)).andExpect(jsonPath("$.data[0].content.seconds").value(4.5))
                .andExpect(jsonPath("$.data[1].products[0].name").value("DESK")).andExpect(jsonPath("$.data[1].products.length()").value(2));

        call("/home/order", "{\"referenceIds\":[\"" + second + "\"]}", STAFF).andExpect(status().isConflict());
        call("/home/order", "{\"referenceIds\":[\"" + second + "\",\"" + first + "\"]}", STAFF).andExpect(status().isOk());
        shop("/home", "{}").andExpect(jsonPath("$.data[0].referenceId").value(second));

        // A picture still in use stays, however old. Once its section is gone, so is the picture.
        jdbc.update("UPDATE product.shop_image SET created_at = created_at - INTERVAL '2 days'");
        call("/home/delete", "{\"referenceId\":\"" + second + "\"}", STAFF).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/shop/images/" + picture)).andExpect(status().isOk());
        call("/home/delete", "{\"referenceId\":\"" + first + "\"}", STAFF).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/shop/images/" + picture)).andExpect(status().isNotFound());
    }

    @Test
    void sectionsKeepToTheirTimeAndSwitch() throws Exception {
        String content = "{\"source\":\"PICKED\",\"productReferenceIds\":[\"CHAIR-%s\",\"LAMP-%s\",\"GONE\"]}".formatted(id, id);
        String section = save("PRODUCTS", "Picked", content);
        shop("/home", "{}").andExpect(jsonPath("$.data[0].products[0].name").value("CHAIR")).andExpect(jsonPath("$.data[0].products.length()").value(2));
        String change = "{\"referenceId\":\"%s\",\"version\":%d,\"kindCode\":\"PRODUCTS\",\"content\":%s,\"activeCode\":\"%s\",\"startsAt\":\"%s\"}";
        call("/home/save", change.formatted(section, 0, content, "ACTV", in(1)), STAFF).andExpect(status().isOk());
        shop("/home", "{}").andExpect(jsonPath("$.data.length()").value(0));
        call("/home/list", "{}", STAFF).andExpect(jsonPath("$.data.length()").value(1));
        call("/home/save", change.formatted(section, 0, content, "ACTV", in(-1)), STAFF).andExpect(status().isConflict());
        call("/home/save", change.formatted(section, 1, content, "INACTV", in(-1)), STAFF).andExpect(status().isOk());
        shop("/home", "{}").andExpect(jsonPath("$.data.length()").value(0));
        call("/home/save", change.formatted(section, 2, content, "ACTV", in(-1)), STAFF).andExpect(status().isOk());
        shop("/home", "{}").andExpect(jsonPath("$.data.length()").value(1));
    }

    @Test
    void aDealIsWhatCustomersPayWhileItLasts() throws Exception {
        deal("DESK", "30", null, in(2)).andExpect(status().isBadRequest());
        deal("DESK", "12", in(3), in(2)).andExpect(status().isBadRequest());
        deal("DESK", "12", null, in(2)).andExpect(status().isOk());
        String detail = "{\"referenceId\":\"DESK-" + id + "\"}";
        shop("/products/detail", detail).andExpect(jsonPath("$.data.price").value(12)).andExpect(jsonPath("$.data.ordinaryPrice").value(30)).andExpect(jsonPath("$.data.dealEndsAt").isNotEmpty());
        // Sorting and filtering go by the price that is paid.
        shop("/products/search", "{\"sort\":\"PRICE_LOW\"}").andExpect(jsonPath("$.data.items[1].name").value("DESK"));
        shop("/products/search", "{\"maxPrice\":15}").andExpect(jsonPath("$.data.totalElements").value(2));
        shop("/products/filters", "{}").andExpect(jsonPath("$.data.maxPrice").value(20));
        shop("/products/search", "{\"dealsOnly\":true}").andExpect(jsonPath("$.data.totalElements").value(1));
        reserve("A", "DESK", "30").andExpect(status().isConflict());
        reserve("A", "DESK", "12").andExpect(status().isOk()).andExpect(jsonPath("$.data[0].price").value(12));

        jdbc.update("UPDATE product.product SET deal_starts_at = CURRENT_TIMESTAMP - INTERVAL '2 hours', deal_ends_at = CURRENT_TIMESTAMP - INTERVAL '1 second' WHERE reference_id = ?", "DESK-" + id);
        reserve("B", "DESK", "12").andExpect(status().isConflict());
        shop("/products/detail", detail).andExpect(jsonPath("$.data.price").value(30)).andExpect(jsonPath("$.data.ordinaryPrice").isEmpty());
        call("/deal/list", "{}", STAFF).andExpect(jsonPath("$.data[?(@.referenceId=='DESK-" + id + "')].dealPrice").value(12.0));
        call("/deal/remove", detail, SELLER).andExpect(status().isForbidden());
        call("/deal/remove", detail, STAFF).andExpect(status().isOk()).andExpect(jsonPath("$.data.dealPrice").isEmpty());
    }

    @Test
    void theOrdinaryPriceStaysAboveTheDeal() throws Exception {
        deal("DESK", "12", null, in(2)).andExpect(status().isOk());
        String change = "{\"referenceId\":\"DESK-%s\",\"version\":1,\"sellerPartyReferenceId\":\"S-%s\",\"categoryReferenceId\":\"C-%s\",\"sku\":\"DESK\",\"name\":\"DESK\",\"price\":%s,\"currencyCode\":\"INR\"}";
        call("/update", change.formatted(id, id, id, "12"), SELLER).andExpect(status().isConflict());
        call("/update", change.formatted(id, id, id, "25"), SELLER).andExpect(status().isOk());
    }

    @Test
    void trendingIsWhatWasReallyBought() throws Exception {
        save("PRODUCTS", "Trending", "{\"source\":\"TRENDING\"}");
        shop("/home", "{}").andExpect(jsonPath("$.data.length()").value(0));
        reserve("A", "LAMP", "10").andExpect(status().isOk());
        for (String checkout : List.of("B", "C")) {
            reserve(checkout, "CHAIR", "20").andExpect(status().isOk());
        }
        reserve("D", "DESK", "30").andExpect(status().isOk());
        call("/stock/release", "{\"sourceReference\":\"D" + id + "\"}", STAFF).andExpect(status().isOk());
        shop("/home", "{}").andExpect(jsonPath("$.data[0].products.length()").value(2)).andExpect(jsonPath("$.data[0].products[0].name").value("CHAIR"));
    }
}
