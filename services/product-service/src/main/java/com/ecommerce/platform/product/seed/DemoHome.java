package com.ecommerce.platform.product.seed;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ecommerce.platform.product.domain.HomeContent;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** The content of demo-home.json. A picture HIMG-DEMO-office is demo-images/banners/office.webp. */
record DemoHome(List<DemoSection> sections, Map<String, BigDecimal> deals) {

    static final String PICTURE = "HIMG-DEMO-";

    record DemoSection(String kind, String title, String subtitle, HomeContent content) {
    }

    static DemoHome load() throws IOException {
        try (InputStream file = DemoHome.class.getResourceAsStream("/demo-home.json")) {
            if (file == null) {
                throw new IOException("demo-home.json is missing");
            }
            return new ObjectMapper().readValue(file, DemoHome.class);
        }
    }
}
