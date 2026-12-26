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
import org.springframework.mock.web.MockMultipartFile;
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
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Pictures, the public shop and stock for orders. Every test uses its own seller and product. */
@SpringBootTest
class ShopIntegrationTest extends AbstractIntegrationTest {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0, 0, 0};
    private static final String[] SELLER = {"PRODUCT_READ", "PRODUCT_WRITE"};
    private static final String[] SERVICE = {"PRODUCT_READ", "PRODUCT_WRITE", "PRODUCT_ALL"};

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private JdbcTemplate jdbc;
    @Value("${jwt.secret}") private String secret;
    @MockitoBean(name = "partyClient") private PartyClient partyClient;
    private MockMvc mockMvc;
    private String product;
    private String seller;
    private String category;

    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
        String id = UUID.randomUUID().toString().substring(0, 8);
        product = "P-" + id;
        seller = "S-" + id;
        category = "C-" + id;
        jdbc.update("INSERT INTO product.category (reference_id, name) VALUES (?, ?)", category, "Shelf " + id);
        jdbc.update("INSERT INTO product.product (reference_id, seller_party_reference_id, seller_name, category_id, name, sku, price, currency_code, "
                + "stock_quantity, low_stock_threshold, status_code) SELECT ?, ?, 'Test Shop', id, 'Blue desk lamp', 'LAMP', 10, 'USD', 3, 5, 'ACTIVE' "
                + "FROM product.category WHERE reference_id = ?", product, seller, category);
        when(partyClient.findSellers(any())).thenReturn(List.of(new SellerResponse(seller, "Test Shop", true)));
        when(partyClient.findActiveSellers()).thenReturn(Set.of(seller));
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

    private ResultActions upload(byte[] file) throws Exception {
        return mockMvc.perform(multipart("/api/v1/product/image/upload").file(new MockMultipartFile("file", "x.png", "image/png", file))
                .param("referenceId", product).header("Authorization", token(SELLER)));
    }

    private String reserve(int quantity, String price) {
        return "{\"sourceReference\":\"CHK-%s\",\"lines\":[{\"productReferenceId\":\"%s\",\"quantity\":%d,\"expectedPrice\":%s}]}".formatted(product, product, quantity, price);
    }

    private int stock() {
        return jdbc.queryForObject("SELECT stock_quantity FROM product.product WHERE reference_id = ?", Integer.class, product);
    }

    @Test
    void picturesAreCheckedOrderedAndPublic() throws Exception {
        upload("<svg onload=alert(1)></svg>".getBytes(StandardCharsets.UTF_8)).andExpect(status().isBadRequest());
        upload(PNG).andExpect(status().isOk());
        String json = upload(PNG).andExpect(jsonPath("$.data.imageReferences.length()").value(2)).andReturn().getResponse().getContentAsString();
        String second = JsonPath.read(json, "$.data.imageReferences[1]");
        String image = "{\"referenceId\":\"" + product + "\",\"imageReferenceId\":\"" + second + "\"}";
        call("/image/main", image, SELLER).andExpect(jsonPath("$.data.imageReferences[0]").value(second));
        call("/search", "{}", SELLER).andExpect(jsonPath("$.data.content[0].imageReferences[0]").value(second));
        mockMvc.perform(get("/api/v1/shop/images/" + second)).andExpect(status().isOk()).andExpect(content().contentType("image/png")).andExpect(content().bytes(PNG));
        call("/image/delete", image, SELLER).andExpect(jsonPath("$.data.imageReferences.length()").value(1));
        mockMvc.perform(get("/api/v1/shop/images/" + second)).andExpect(status().isNotFound());
    }

    @Test
    void picturesOfOtherSellersAreOutOfReach() throws Exception {
        when(partyClient.findSellers(any())).thenReturn(List.of());
        upload(PNG).andExpect(status().isNotFound());
    }

    @Test
    void theShopShowsWhatIsOnSaleWithoutExactStock() throws Exception {
        shop("/products/search", "{\"query\":\"lamp BLUE\"}").andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].onlyLeft").value(3)).andExpect(jsonPath("$.data.content[0].stockQuantity").doesNotExist())
                .andExpect(jsonPath("$.data.content[0].sku").doesNotExist());
        shop("/products/search", "{\"query\":\"%\"}").andExpect(jsonPath("$.data.totalElements").value(0));
        shop("/categories", "{}").andExpect(jsonPath("$.data.length()").value(1)).andExpect(jsonPath("$.data[0].count").value(1));
        jdbc.update("UPDATE product.product SET status_code = 'DRAFT' WHERE reference_id = ?", product);
        shop("/products/detail", "{\"referenceId\":\"" + product + "\"}").andExpect(status().isNotFound());
    }

    @Test
    void suspendingASellerTakesTheirProductsOffTheShelf() throws Exception {
        when(partyClient.findActiveSellers()).thenReturn(Set.of());
        shop("/products/search", "{}").andExpect(jsonPath("$.data.totalElements").value(0));
        call("/stock/reserve", reserve(1, "10"), SERVICE).andExpect(status().isConflict());
    }

    @Test
    void stockIsReservedForAnOrderAndGivenBackOnce() throws Exception {
        call("/stock/reserve", reserve(1, "10"), SELLER).andExpect(status().isForbidden());
        call("/stock/reserve", reserve(1, "9.99"), SERVICE).andExpect(status().isConflict());
        call("/stock/reserve", reserve(4, "10"), SERVICE).andExpect(status().isConflict());
        assertEquals(3, stock());
        call("/stock/reserve", reserve(2, "10.00"), SERVICE).andExpect(status().isOk()).andExpect(jsonPath("$.data[0].sellerName").value("Test Shop"));
        assertEquals(1, stock());
        String release = "{\"sourceReference\":\"CHK-" + product + "\",\"productReferenceIds\":%s}";
        call("/stock/release", release.formatted("[\"SOMETHING-ELSE\"]"), SERVICE).andExpect(status().isOk());
        assertEquals(1, stock());
        for (int i = 0; i < 2; i++) {
            call("/stock/release", release.formatted("null"), SERVICE).andExpect(status().isOk());
            assertEquals(3, stock());
        }
    }
}
