package com.ecommerce.platform.product.seed;

import com.ecommerce.platform.product.constants.SizeScale;
import com.ecommerce.platform.product.seed.DemoCatalogue.DemoAttribute;
import com.ecommerce.platform.product.seed.DemoCatalogue.DemoCategory;
import com.ecommerce.platform.product.seed.DemoCatalogue.DemoLink;
import com.ecommerce.platform.product.seed.DemoCatalogue.DemoProduct;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The seeder skips what it cannot place, so mistakes in demo-catalogue.json would go unnoticed. */
class DemoCatalogueTest {

    @Test
    void everyDemoProductFollowsTheRules() throws Exception {
        DemoCatalogue catalogue = DemoCatalogue.load();
        Map<String, DemoAttribute> attributes = catalogue.attributes().stream().collect(Collectors.toMap(DemoAttribute::code, Function.identity()));
        Map<String, DemoCategory> categories = new HashMap<>();
        for (DemoCategory category : catalogue.categories()) {
            assertTrue(category.parent() == null || categories.containsKey(category.parent()), category.code() + " comes before its parent");
            assertTrue(category.parent() == null || categories.get(category.parent()).parent() == null, category.code() + " is on a third level");
            category.attributes().forEach(link -> assertTrue(attributes.containsKey(link.code()), category.code() + " uses unknown " + link.code()));
            categories.put(category.code(), category);
        }
        for (DemoProduct product : catalogue.products()) {
            DemoCategory category = categories.get(product.category());
            assertTrue(category != null, product.reference() + " has an unknown category");
            assertFalse(categories.values().stream().anyMatch(c -> category.code().equals(c.parent())), product.reference() + " sits in a parent category");
            Map<String, Boolean> required = new HashMap<>();
            if (category.parent() != null) {
                categories.get(category.parent()).attributes().forEach(link -> required.put(link.code(), link.required()));
            }
            category.attributes().forEach((DemoLink link) -> required.put(link.code(), link.required()));
            Map<String, List<String>> chosen = product.options().stream().map(o -> o.split(":"))
                    .collect(Collectors.groupingBy(o -> o[0], Collectors.mapping(o -> o[1], Collectors.toList())));
            chosen.forEach((code, options) -> {
                assertTrue(required.containsKey(code), product.reference() + " cannot have " + code);
                assertTrue(attributes.get(code).multiple() || options.size() == 1, product.reference() + " has several of " + code);
                options.forEach(o -> assertEquals(1, attributes.get(code).options().stream().filter(x -> x.code().equals(o)).count(), product.reference() + " " + code + ":" + o));
            });
            DemoCategory top = category.parent() == null ? category : categories.get(category.parent());
            assertEquals(top.audience() == null, product.audience() == null, product.reference() + " says who it is for when it should not, or the other way round");
            assertTrue(top.audience() == null || "CHOOSE".equals(top.audience()) || top.audience().equals(product.audience()), product.reference() + " is for the wrong people");
            String scale = category.sizes() == null ? top.sizes() : category.sizes();
            assertEquals(scale == null, product.sizes() == null, product.reference() + " and its sizes");
            if (scale != null) {
                assertTrue(SizeScale.valueOf(scale).sizes().containsAll(product.sizes().keySet()), product.reference() + " has unknown sizes");
                assertEquals(product.stock(), product.sizes().values().stream().mapToInt(Integer::intValue).sum(), product.reference() + " sizes and stock");
            }
            required.forEach((code, needed) -> assertTrue(!needed || chosen.containsKey(code), product.reference() + " lacks " + code));
        }
    }
}
