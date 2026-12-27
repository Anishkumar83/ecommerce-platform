package com.ecommerce.platform.product.seed;

import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** The content of demo-catalogue.json. Codes become references: PATT-FABRIC, POPT-FABRIC-COTTON, PCAT-MEN. */
record DemoCatalogue(List<DemoAttribute> attributes, List<DemoCategory> categories, List<DemoProduct> products) {

    record DemoAttribute(String code, String name, boolean multiple, List<DemoOption> options) {
        String reference() {
            return "PATT-" + code;
        }
    }

    record DemoOption(String code, String name, String colorHex) {
        String reference(DemoAttribute attribute) {
            return "POPT-" + attribute.code() + "-" + code;
        }
    }

    /**
     * @param parent code of the category above, or null at the top
     * @param audience who its products are for, and sizes the scale they come in. Null as in the parent
     */
    record DemoCategory(String code, String name, String parent, List<DemoLink> attributes, String audience, String sizes) {
    }

    record DemoLink(String code, boolean required) {
    }

    /**
     * @param options such as FABRIC:COTTON
     * @param sizes units per size, or null. They add up to the stock
     */
    record DemoProduct(String reference, String seller, String sellerName, String category, String sku, String name, String description,
                       BigDecimal price, int stock, int lowStock, String status, List<String> options, String audience, Map<String, Integer> sizes) {
        List<String> optionReferences() {
            return options.stream().map(o -> "POPT-" + o.replace(':', '-')).toList();
        }
    }

    static DemoCatalogue load() throws IOException {
        try (InputStream file = DemoCatalogue.class.getResourceAsStream("/demo-catalogue.json")) {
            if (file == null) {
                throw new IOException("demo-catalogue.json is missing");
            }
            return new ObjectMapper().readValue(file, DemoCatalogue.class);
        }
    }
}
