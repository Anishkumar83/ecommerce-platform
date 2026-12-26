package com.ecommerce.platform.product.seed;

import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.repository.CategoryRepository;
import com.ecommerce.platform.product.repository.ProductRepository;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;

import java.math.BigDecimal;

/**
 * Development only: gives the demo sellers from party-service something to sell. Skips whatever exists.
 * Annotations such as @Profile do nothing on a bean declared in XML, so context.xml limits the profiles.
 */
@Slf4j
@Setter
@NoArgsConstructor
public class ProductDemoSeeder implements CommandLineRunner {

    private boolean enabled;
    private CategoryRepository categoryRepository;
    private ProductRepository productRepository;

    @Override
    public void run(String... args) {
        if (!enabled) {
            return;
        }
        String[] names = {"Audio", "Computers", "Home", "Office", "Fashion"};
        for (int i = 0; i < names.length; i++) {
            String ref = "PCAT-" + names[i].toUpperCase();
            if (categoryRepository.findByReferenceId(ref).isEmpty()) {
                categoryRepository.save(Category.builder().referenceId(ref).name(names[i]).sortOrder(i + 1).activeCode("ACTV")
                        .createdBy("SYSTEM").updatedBy("SYSTEM").build());
            }
        }
        String alpha = "PTY-SELLER-001";
        String beta = "PTY-SELLER-002";
        seed("PRD-DEMO-01", alpha, "Seller Alpha", "PCAT-AUDIO", "AUR-01", "Aurora noise-cancelling headphones", "249.99", 84, 10, "ACTIVE");
        seed("PRD-DEMO-02", alpha, "Seller Alpha", "PCAT-OFFICE", "LUM-02", "Lumina standing desk", "599.00", 12, 5, "ACTIVE");
        seed("PRD-DEMO-03", alpha, "Seller Alpha", "PCAT-COMPUTERS", "VRT-03", "Vortex mechanical keyboard", "129.50", 4, 10, "ACTIVE");
        seed("PRD-DEMO-04", alpha, "Seller Alpha", "PCAT-HOME", "SOL-04", "Solaris air purifier", "189.99", 0, 5, "ACTIVE");
        seed("PRD-DEMO-05", beta, "Seller Beta", "PCAT-COMPUTERS", "ZEN-05", "Zenith 4K monitor", "799.00", 35, 8, "ACTIVE");
        seed("PRD-DEMO-06", beta, "Seller Beta", "PCAT-HOME", "HYD-06", "HydroFlow insulated tumbler", "44.95", 0, 20, "DRAFT");
        seed("PRD-DEMO-07", beta, "Seller Beta", "PCAT-AUDIO", "PUL-07", "Pulse portable speaker", "89.00", 61, 15, "ACTIVE");
        seed("PRD-DEMO-08", beta, "Seller Beta", "PCAT-COMPUTERS", "NOV-08", "Nova wireless mouse", "39.90", 7, 12, "ACTIVE");
    }

    private void seed(String ref, String seller, String sellerName, String category, String sku, String name, String price, int stock, int low, String status) {
        if (productRepository.findByReferenceId(ref).isPresent() || productRepository.skuTaken(seller, sku, null)) {
            return;
        }
        Product product = productRepository.save(Product.builder().referenceId(ref).sellerPartyReferenceId(seller).sellerName(sellerName)
                .categoryId(categoryRepository.findByReferenceId(category).orElseThrow().getId()).sku(sku).name(name).price(new BigDecimal(price))
                .currencyCode("USD").lowStockThreshold(low).statusCode(status).createdBy("SYSTEM").updatedBy("SYSTEM").build());
        if (stock > 0) {
            productRepository.adjustStock(product.getId(), stock, "SYSTEM");
            productRepository.addMovement(product.getId(), ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), stock, "RECEIVED", "First delivery", "SYSTEM");
        }
        log.info("Seeded demo product {}", ref);
    }
}
