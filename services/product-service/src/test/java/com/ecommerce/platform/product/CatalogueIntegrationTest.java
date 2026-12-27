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
import java.util.Set;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Subcategories, product details and the filters of the shop. */
@SpringBootTest(properties = "demo.seed.enabled=false")
class CatalogueIntegrationTest extends AbstractIntegrationTest {

    private static final String[] SELLER = {"PRODUCT_READ", "PRODUCT_WRITE"};
    private static final String[] STAFF = {"PRODUCT_READ", "PRODUCT_WRITE", "PRODUCT_ALL"};

    @Autowired private WebApplicationContext context;
    @Autowired private Collection<Filter> filters;
    @Autowired private JdbcTemplate jdbc;
    @Value("${jwt.secret}") private String secret;
    @MockitoBean(name = "partyClient") private PartyClient partyClient;
    private MockMvc mockMvc;

    /** Men > Shirts with a colour (inherited, several allowed) and a fabric (required), and Shoes with nothing. */
    @BeforeEach
    void setUp() {
        DefaultMockMvcBuilder builder = MockMvcBuilders.webAppContextSetup(context);
        filters.forEach(filter -> builder.addFilters(filter));
        mockMvc = builder.build();
        SellerResponse mine = new SellerResponse("S-1", "My Shop", true);
        when(partyClient.findSellers(any())).thenReturn(List.of(mine));
        when(partyClient.findSeller(any())).thenReturn(Optional.of(mine));
        when(partyClient.findActiveSellers()).thenReturn(Set.of("S-1"));

        jdbc.execute("TRUNCATE product.stock_movement, product.product, product.category, product.attribute RESTART IDENTITY CASCADE");
        jdbc.update("INSERT INTO product.category (reference_id, name, parent_id, sort_order) VALUES ('MEN', 'Men', NULL, 1), ('SHOES', 'Shoes', NULL, 2), "
                + "('SHIRTS', 'Shirts', 1, 1), ('KNITS', 'Sweaters', 1, 2)");
        jdbc.update("INSERT INTO product.attribute (reference_id, name, multiple, sort_order) VALUES ('COLOUR', 'Colour', TRUE, 1), ('FABRIC', 'Fabric', FALSE, 2)");
        jdbc.update("INSERT INTO product.attribute_option (reference_id, attribute_id, name, color_hex, sort_order) VALUES ('WHITE', 1, 'White', '#FFFFFF', 0), "
                + "('BLUE', 1, 'Blue', '#0000FF', 1), ('COTTON', 2, 'Cotton', NULL, 0), ('LINEN', 2, 'Linen', NULL, 1), ('WOOL', 2, 'Wool', NULL, 2)");
        jdbc.update("INSERT INTO product.category_attribute (category_id, attribute_id, required) VALUES (1, 1, FALSE), (3, 2, TRUE)");
    }

    private ResultActions call(String path, String body, String... permissions) throws Exception {
        String token = Jwts.builder().subject("tester").claim("userReferenceId", "USR-1").claim("roles", List.of("SOME_ROLE"))
                .claim("permissions", List.of(permissions)).expiration(Date.from(Instant.now().plusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
        return mockMvc.perform(post("/api/v1/product" + path).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions shop(String path, String body) throws Exception {
        return mockMvc.perform(post("/api/v1/shop" + path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String product(String sku, String category, String options) {
        return "{\"sellerPartyReferenceId\":\"S-1\",\"categoryReferenceId\":\"" + category + "\",\"sku\":\"" + sku + "\",\"name\":\"Item " + sku
                + "\",\"price\":10,\"currencyCode\":\"USD\",\"optionReferenceIds\":" + options + "}";
    }

    private static String edit(String reference, int version, String product) {
        return product.replaceFirst("\\{", "{\"referenceId\":\"" + reference + "\",\"version\":" + version + ",");
    }

    private String create(String sku, String category, String options) throws Exception {
        return JsonPath.read(call("/create", product(sku, category, options), SELLER).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.data.referenceId");
    }

    private ResultActions publish(String reference, int version) throws Exception {
        return call("/status", "{\"referenceId\":\"" + reference + "\",\"version\":" + version + ",\"statusCode\":\"ACTIVE\"}", SELLER);
    }

    private void onSale(String sku, String category, String price, String currency, String options) throws Exception {
        String reference = create(sku, category, options);
        jdbc.update("UPDATE product.product SET status_code = 'ACTIVE', price = ?::numeric, currency_code = ? WHERE reference_id = ?", price, currency, reference);
    }

    @Test
    void categoriesHaveTwoLevels() throws Exception {
        call("/category/list", "{}", SELLER).andExpect(jsonPath("$.data[?(@.referenceId=='MEN')].childCount").value(2))
                .andExpect(jsonPath("$.data[?(@.referenceId=='SHIRTS')].parentName").value("Men"))
                .andExpect(jsonPath("$.data[?(@.referenceId=='SHIRTS')].attributes[0].attributeReferenceId").value("FABRIC"))
                .andExpect(jsonPath("$.data[?(@.referenceId=='SHIRTS')].attributes.length()").value(1));
        call("/category/save", "{\"name\":\"shirts\",\"parentReferenceId\":\"MEN\"}", STAFF).andExpect(status().isConflict());
        call("/category/save", "{\"name\":\"Shirts\",\"parentReferenceId\":\"SHOES\"}", STAFF).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.parentReferenceId").value("SHOES"));
        call("/category/save", "{\"name\":\"Formal\",\"parentReferenceId\":\"SHIRTS\"}", STAFF).andExpect(status().isBadRequest());
        String men = "{\"referenceId\":\"MEN\",\"version\":0,\"name\":\"Men\",\"parentReferenceId\":%s}";
        call("/category/save", men.formatted("\"SHOES\""), STAFF).andExpect(status().isBadRequest());
        call("/category/save", men.formatted("\"MEN\""), STAFF).andExpect(status().isBadRequest());
        call("/category/save", men.formatted("null"), STAFF).andExpect(status().isOk()).andExpect(jsonPath("$.data.attributes.length()").value(1));
        call("/category/save", men.formatted("null"), STAFF).andExpect(status().isConflict());
    }

    @Test
    void aStaleCategorySaveChangesNoAttributes() throws Exception {
        String shirts = "{\"referenceId\":\"SHIRTS\",\"version\":%d,\"name\":\"Shirts\",\"parentReferenceId\":\"MEN\",\"attributes\":%s}";
        call("/category/save", shirts.formatted(7, "[]"), STAFF).andExpect(status().isConflict());
        call("/category/attributes", "{\"referenceId\":\"SHIRTS\"}", SELLER).andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].name").value("Colour")).andExpect(jsonPath("$.data[0].inherited").value(true))
                .andExpect(jsonPath("$.data[1].name").value("Fabric")).andExpect(jsonPath("$.data[1].required").value(true));
        // The subcategory's own "required" wins over that of its parent.
        call("/category/save", shirts.formatted(0, "[{\"attributeReferenceId\":\"COLOUR\",\"required\":true}]"), STAFF).andExpect(status().isOk());
        call("/category/attributes", "{\"referenceId\":\"SHIRTS\"}", SELLER).andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].required").value(true)).andExpect(jsonPath("$.data[0].inherited").value(false));
        call("/category/save", shirts.formatted(1, "[{\"attributeReferenceId\":\"NOPE\"}]"), STAFF).andExpect(status().isBadRequest());
    }

    @Test
    void staffManageAttributes() throws Exception {
        call("/attribute/save", "{\"name\":\"Pattern\"}", SELLER).andExpect(status().isForbidden());
        call("/attribute/save", "{\"name\":\"fabric\"}", STAFF).andExpect(status().isConflict());
        call("/attribute/save", "{\"name\":\"Pattern\",\"options\":[{\"name\":\"Plain\"},{\"name\":\"plain\"}]}", STAFF).andExpect(status().isConflict());
        call("/attribute/save", "{\"name\":\"Pattern\",\"options\":[{\"name\":\"Plain\",\"colorHex\":\"red\"}]}", STAFF).andExpect(status().isBadRequest());
        call("/attribute/save", "{\"name\":\"Pattern\",\"multiple\":true,\"sortOrder\":3,\"options\":[{\"name\":\"Plain\"},{\"name\":\"Checked\"}]}", STAFF)
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.version").value(0)).andExpect(jsonPath("$.data.options[1].name").value("Checked"));

        // Two options swap names, one is left out and stays.
        String fabric = "{\"referenceId\":\"FABRIC\",\"version\":0,\"name\":\"Material\",\"sortOrder\":2,\"options\":["
                + "{\"referenceId\":\"LINEN\",\"name\":\"Cotton\"},{\"referenceId\":\"COTTON\",\"name\":\"Linen\",\"activeCode\":\"INACTV\"}]}";
        call("/attribute/save", fabric, STAFF).andExpect(status().isOk()).andExpect(jsonPath("$.data.version").value(1))
                .andExpect(jsonPath("$.data.options.length()").value(3)).andExpect(jsonPath("$.data.options[0].referenceId").value("LINEN"))
                .andExpect(jsonPath("$.data.options[0].name").value("Cotton"));
        call("/attribute/save", fabric, STAFF).andExpect(status().isConflict());
        call("/attribute/save", fabric.replace("\"FABRIC\",\"version\":0", "\"COLOUR\",\"version\":0"), STAFF).andExpect(status().isConflict());
        call("/category/attributes", "{\"referenceId\":\"SHIRTS\"}", SELLER).andExpect(jsonPath("$.data[1].options.length()").value(2));
    }

    @Test
    void optionsHaveToFitTheCategory() throws Exception {
        call("/create", product("A", "MEN", "[]"), SELLER).andExpect(status().isBadRequest());
        call("/create", product("A", "SHOES", "[\"COTTON\"]"), SELLER).andExpect(status().isBadRequest());
        call("/create", product("A", "SHIRTS", "[\"COTTON\",\"LINEN\"]"), SELLER).andExpect(status().isBadRequest());
        call("/create", product("A", "SHIRTS", "[\"NOPE\"]"), SELLER).andExpect(status().isBadRequest());
        jdbc.update("UPDATE product.attribute_option SET active_code = 'INACTV' WHERE reference_id = 'WOOL'");
        call("/create", product("A", "SHIRTS", "[\"WOOL\"]"), SELLER).andExpect(status().isBadRequest());

        String ref = create("A", "SHIRTS", "[\"WHITE\",\"BLUE\",\"COTTON\"]");
        call("/detail", "{\"referenceId\":\"" + ref + "\"}", SELLER).andExpect(jsonPath("$.data.parentCategoryName").value("Men"))
                .andExpect(jsonPath("$.data.details[0].options.length()").value(2)).andExpect(jsonPath("$.data.details[1].options[0].name").value("Cotton"));
        call("/search", "{\"categoryReferenceId\":\"MEN\"}", SELLER).andExpect(jsonPath("$.data.content[0].details.length()").value(2));

        // Switched off after it was chosen: it may stay.
        jdbc.update("UPDATE product.attribute_option SET active_code = 'INACTV' WHERE reference_id = 'COTTON'");
        call("/update", edit(ref, 0, product("A", "SHIRTS", "[\"COTTON\"]")), SELLER).andExpect(status().isOk()).andExpect(jsonPath("$.data.details.length()").value(1));
        call("/update", edit(ref, 1, product("A", "SHIRTS", "null")), SELLER).andExpect(status().isOk()).andExpect(jsonPath("$.data.details.length()").value(1));
        call("/update", edit(ref, 2, product("A", "SHOES", "null")), SELLER).andExpect(status().isBadRequest());
        call("/update", edit(ref, 2, product("A", "SHOES", "[]")), SELLER).andExpect(status().isOk()).andExpect(jsonPath("$.data.details.length()").value(0));
    }

    @Test
    void requiredDetailsAreNeededOnSaleOnly() throws Exception {
        String ref = create("A", "SHIRTS", "null");
        publish(ref, 0).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Choose a fabric before putting this product on sale."));
        call("/update", edit(ref, 0, product("A", "SHIRTS", "[\"LINEN\"]")), SELLER).andExpect(status().isOk());
        publish(ref, 1).andExpect(status().isOk());
        call("/update", edit(ref, 2, product("A", "SHIRTS", "[]")), SELLER).andExpect(status().isBadRequest());
        call("/detail", "{\"referenceId\":\"" + ref + "\"}", SELLER).andExpect(jsonPath("$.data.version").value(2)).andExpect(jsonPath("$.data.details.length()").value(1));
    }

    @Test
    void aProductAlreadyInAParentCategoryCanStillBeEdited() throws Exception {
        String ref = create("A", "SHOES", "[]");
        jdbc.update("INSERT INTO product.category (reference_id, name, parent_id) VALUES ('BOOTS', 'Boots', 2)");
        call("/update", edit(ref, 0, product("A", "SHOES", "[]")), SELLER).andExpect(status().isOk());
        call("/update", edit(ref, 1, product("A", "MEN", "[]")), SELLER).andExpect(status().isBadRequest());
        call("/update", edit(ref, 1, product("A", "BOOTS", "[]")), SELLER).andExpect(status().isOk());
    }

    @Test
    void customersBrowseAndFilter() throws Exception {
        onSale("A", "SHIRTS", "10", "USD", "[\"WHITE\",\"BLUE\",\"COTTON\"]");
        onSale("B", "SHIRTS", "20", "USD", "[\"WHITE\",\"LINEN\"]");
        onSale("C", "SHIRTS", "30", "USD", "[\"BLUE\",\"LINEN\"]");
        onSale("D", "SHOES", "40", "USD", "[]");
        create("E", "SHIRTS", "[\"WHITE\",\"WOOL\"]"); // A draft: it counts nowhere

        shop("/categories", "{}").andExpect(jsonPath("$.data.length()").value(2)).andExpect(jsonPath("$.data[0].name").value("Men"))
                .andExpect(jsonPath("$.data[0].count").value(3)).andExpect(jsonPath("$.data[0].children.length()").value(1))
                .andExpect(jsonPath("$.data[0].children[0].count").value(3)).andExpect(jsonPath("$.data[1].children.length()").value(0));
        shop("/products/search", "{\"categoryReferenceId\":\"MEN\"}").andExpect(jsonPath("$.data.totalElements").value(3))
                .andExpect(jsonPath("$.data.content[0].parentCategoryReferenceId").value("MEN")).andExpect(jsonPath("$.data.content[0].details.length()").value(2))
                .andExpect(jsonPath("$.data.content[0].sku").doesNotExist()).andExpect(jsonPath("$.data.content[0].stockQuantity").doesNotExist());
        shop("/products/search", "{\"query\":\"linen men\"}").andExpect(jsonPath("$.data.totalElements").value(2));
        shop("/products/search", "{\"query\":\"wool\"}").andExpect(jsonPath("$.data.totalElements").value(0));
        shop("/products/search", "{\"optionReferenceIds\":[\"COTTON\",\"LINEN\"]}").andExpect(jsonPath("$.data.totalElements").value(3));
        shop("/products/search", "{\"optionReferenceIds\":[\"WHITE\",\"LINEN\"]}").andExpect(jsonPath("$.data.totalElements").value(1));
        shop("/products/search", "{\"minPrice\":20,\"maxPrice\":30}").andExpect(jsonPath("$.data.totalElements").value(2));

        shop("/products/filters", "{}").andExpect(jsonPath("$.data.minPrice").value(10)).andExpect(jsonPath("$.data.maxPrice").value(40))
                .andExpect(jsonPath("$.data.currencyCode").value("USD")).andExpect(jsonPath("$.data.attributes.length()").value(2))
                .andExpect(jsonPath("$.data.attributes[1].options.length()").value(2)); // No wool

        // Linen is chosen: fabric counts ignore that, colour counts and the price range follow it.
        shop("/products/filters", "{\"optionReferenceIds\":[\"LINEN\"]}").andExpect(jsonPath("$.data.minPrice").value(20))
                .andExpect(jsonPath("$.data.attributes[0].options[0].count").value(1)).andExpect(jsonPath("$.data.attributes[0].options[1].count").value(1))
                .andExpect(jsonPath("$.data.attributes[1].options[0].name").value("Cotton")).andExpect(jsonPath("$.data.attributes[1].options[0].count").value(1))
                .andExpect(jsonPath("$.data.attributes[1].options[1].count").value(2));
        // Counts follow the chosen price, the range does not. Chosen options stay even at zero.
        shop("/products/filters", "{\"maxPrice\":10,\"optionReferenceIds\":[\"LINEN\"]}").andExpect(jsonPath("$.data.maxPrice").value(30))
                .andExpect(jsonPath("$.data.attributes.length()").value(1)).andExpect(jsonPath("$.data.attributes[0].options[0].count").value(1))
                .andExpect(jsonPath("$.data.attributes[0].options[1].name").value("Linen")).andExpect(jsonPath("$.data.attributes[0].options[1].count").value(0));

        jdbc.update("UPDATE product.attribute SET active_code = 'INACTV' WHERE reference_id = 'COLOUR'");
        onSale("F", "SHOES", "5", "EUR", "[]");
        shop("/products/filters", "{}").andExpect(jsonPath("$.data.currencyCode").doesNotExist()).andExpect(jsonPath("$.data.minPrice").doesNotExist())
                .andExpect(jsonPath("$.data.attributes.length()").value(1));
        when(partyClient.findActiveSellers()).thenReturn(Set.of());
        shop("/products/filters", "{}").andExpect(status().isOk()).andExpect(jsonPath("$.data.attributes.length()").value(0));
    }

    /** What each number promises is what the search finds after adding that option. */
    @Test
    void filterCountsAgreeWithSearch() throws Exception {
        onSale("A", "SHIRTS", "10", "USD", "[\"WHITE\",\"BLUE\",\"COTTON\"]");
        onSale("B", "SHIRTS", "20", "USD", "[\"WHITE\",\"LINEN\"]");
        onSale("C", "SHIRTS", "30", "USD", "[\"BLUE\",\"WOOL\"]");
        String body = "{\"query\":\"item\",\"categoryReferenceId\":\"MEN\",\"minPrice\":10,\"maxPrice\":20,\"optionReferenceIds\":[%s]}";
        String json = shop("/products/filters", body.formatted("\"WHITE\"")).andReturn().getResponse().getContentAsString();
        for (String fabric : List.of("COTTON", "LINEN")) {
            List<Integer> count = JsonPath.read(json, "$.data.attributes[?(@.referenceId=='FABRIC')].options[?(@.referenceId=='" + fabric + "')].count");
            shop("/products/search", body.formatted("\"WHITE\",\"" + fabric + "\"")).andExpect(jsonPath("$.data.totalElements").value(count.getFirst()));
        }
        List<Integer> blue = JsonPath.read(json, "$.data.attributes[?(@.referenceId=='COLOUR')].options[?(@.referenceId=='BLUE')].count");
        shop("/products/search", body.formatted("\"BLUE\"")).andExpect(jsonPath("$.data.totalElements").value(blue.getFirst()));
    }
}
