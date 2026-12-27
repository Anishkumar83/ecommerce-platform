package com.ecommerce.platform.product.seed;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.time.Instant;
import java.time.Duration;
import com.ecommerce.platform.product.domain.HomeSection;
import com.ecommerce.platform.product.domain.HomeContent;
import com.ecommerce.platform.product.domain.Attribute;
import com.ecommerce.platform.product.domain.AttributeOption;
import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.domain.CategoryAttribute;
import com.ecommerce.platform.product.domain.Product;
import com.ecommerce.platform.product.repository.HomeRepository;
import com.ecommerce.platform.product.repository.AttributeRepository;
import com.ecommerce.platform.product.repository.CategoryRepository;
import com.ecommerce.platform.product.repository.ProductImageRepository;
import com.ecommerce.platform.product.repository.ProductRepository;
import com.ecommerce.platform.product.seed.DemoCatalogue.DemoAttribute;
import com.ecommerce.platform.product.seed.DemoCatalogue.DemoCategory;
import com.ecommerce.platform.product.seed.DemoCatalogue.DemoOption;
import com.ecommerce.platform.product.seed.DemoCatalogue.DemoProduct;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Development only: gives the demo sellers from party-service something to sell, as listed in demo-catalogue.json.
 * Adds what is missing and leaves everything else alone, except for demo products from before subcategories: see {@link #refine}.
 * Annotations such as @Profile do nothing on a bean declared in XML, so context.xml limits the profiles.
 */
@Slf4j
@Setter
@NoArgsConstructor
public class ProductDemoSeeder implements CommandLineRunner {

    private static final String OCCASION = "PATT-OCCASION";
    private static final HomeContent EMPTY = new HomeContent(null, null, null, null, null, null, null, null, null, null, null, null, null, null);


    private boolean enabled;
    private CategoryRepository categoryRepository;
    private AttributeRepository attributeRepository;
    private ProductRepository productRepository;
    private ProductImageRepository productImageRepository;
    private HomeRepository homeRepository;

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled) {
            return;
        }
        DemoCatalogue catalogue;
        try {
            catalogue = DemoCatalogue.load();
        } catch (IOException ex) {
            log.error("Demo products were not added: {}", ex.getMessage());
            return;
        }
        // The front page belongs to whoever edits it, so it is only filled once, together with the occasions it links to.
        boolean first = attributeRepository.findAll().stream().noneMatch(a -> OCCASION.equals(a.getReferenceId()));
        seedAttributes(catalogue.attributes());
        seedCategories(catalogue.categories());
        Map<String, Long> options = attributeRepository.findAll().stream().flatMap(a -> a.getOptions().stream())
                .collect(Collectors.toMap(AttributeOption::getReferenceId, AttributeOption::getId));
        catalogue.products().forEach(p -> seedProduct(p, p.optionReferences().stream().map(options::get).filter(Objects::nonNull).toList()));
        if (first) {
            addOccasions(catalogue, options);
            seedHome();
        }
    }

    /** For products and categories from before there were occasions. */
    private void addOccasions(DemoCatalogue catalogue, Map<String, Long> options) {
        Long occasion = attributeRepository.findAll().stream().filter(a -> OCCASION.equals(a.getReferenceId())).findFirst().orElseThrow().getId();
        List<CategoryAttribute> links = attributeRepository.findCategoryAttributes();
        for (DemoCategory wanted : catalogue.categories()) {
            Category category = categoryRepository.findByReferenceId("PCAT-" + wanted.code()).orElse(null);
            boolean asks = wanted.attributes().stream().anyMatch(a -> OCCASION.equals("PATT-" + a.code()));
            if (category == null || !asks) {
                continue;
            }
            List<CategoryAttribute> own = new ArrayList<>(links.stream().filter(l -> l.categoryId().equals(category.getId())).toList());
            if (own.stream().noneMatch(l -> l.attributeId().equals(occasion))) {
                own.add(new CategoryAttribute(category.getId(), occasion, OCCASION, false));
                attributeRepository.replaceCategoryAttributes(category.getId(), own);
            }
        }
        for (DemoProduct wanted : catalogue.products()) {
            List<Long> occasions = wanted.optionReferences().stream().filter(o -> o.startsWith("POPT-OCCASION-")).map(options::get).filter(Objects::nonNull).toList();
            productRepository.findByReferenceId(wanted.reference()).ifPresent(product -> {
                Set<Long> all = attributeRepository.findDetails(List.of(product.getId())).getOrDefault(product.getId(), List.of()).stream()
                        .flatMap(d -> d.options().stream()).map(o -> options.get(o.referenceId())).filter(Objects::nonNull).collect(Collectors.toSet());
                if (all.addAll(occasions)) {
                    attributeRepository.replaceProductOptions(product.getId(), all);
                }
            });
        }
    }

    /** Replaces the plain front page of a new installation. Sections that staff added stay. */
    private void seedHome() {
        DemoHome home;
        try {
            home = DemoHome.load();
            Set<String> pictures = home.sections().stream().filter(s -> s.content() != null && s.content().cards() != null)
                    .flatMap(s -> s.content().cards().stream()).map(HomeContent.Card::imageReferenceId).collect(Collectors.toSet());
            for (String picture : pictures) {
                if (homeRepository.findImage(picture).isPresent()) {
                    continue;
                }
                try (InputStream file = getClass().getResourceAsStream("/demo-images/banners/" + picture.substring(DemoHome.PICTURE.length()) + ".webp")) {
                    if (file == null) {
                        throw new IOException("The picture " + picture + " is missing");
                    }
                    homeRepository.addImage(picture, "image/webp", file.readAllBytes(), "SYSTEM");
                }
            }
        } catch (IOException ex) {
            log.error("The demo front page was not added: {}", ex.getMessage());
            return;
        }
        homeRepository.findAll().stream().filter(s -> s.getReferenceId().startsWith("HOME-START-") && s.getVersion() == 0).forEach(s -> homeRepository.delete(s.getId()));
        home.sections().forEach(s -> homeRepository.save(HomeSection.builder().referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.HOME_SECTION)).kindCode(s.kind())
                .title(s.title()).subtitle(s.subtitle()).content(s.content() == null ? EMPTY : s.content()).activeCode("ACTV").updatedBy("SYSTEM").build()));
        Instant now = Instant.now();
        home.deals().forEach((reference, dollars) -> productRepository.findByReferenceId(reference)
                .filter(p -> p.getDealPrice() == null && rupees(dollars).compareTo(p.getPrice()) < 0).ifPresent(p -> {
                    p.setDealPrice(rupees(dollars));
                    p.setDealStartsAt(now);
                    p.setDealEndsAt(now.plus(Duration.ofDays(7)));
                    productRepository.updateDeal(p, "SYSTEM", p.getVersion());
                }));
        log.info("Seeded the front page of the shop");
    }

    private void seedAttributes(List<DemoAttribute> attributes) {
        List<Attribute> existing = attributeRepository.findAll();
        for (int i = 0; i < attributes.size(); i++) {
            DemoAttribute wanted = attributes.get(i);
            Attribute attribute = existing.stream().filter(a -> a.getReferenceId().equals(wanted.reference())).findFirst().orElse(null);
            if (attribute == null) {
                if (existing.stream().anyMatch(a -> a.getName().equalsIgnoreCase(wanted.name()))) {
                    continue;
                }
                attribute = Attribute.builder().referenceId(wanted.reference()).name(wanted.name()).multiple(wanted.multiple()).sortOrder(i + 1)
                        .activeCode("ACTV").createdBy("SYSTEM").updatedBy("SYSTEM").options(List.of()).build();
                attribute.setId(attributeRepository.save(attribute));
            }
            for (int j = 0; j < wanted.options().size(); j++) {
                DemoOption option = wanted.options().get(j);
                String reference = option.reference(wanted);
                if (attribute.getOptions().stream().noneMatch(o -> o.getReferenceId().equals(reference) || o.getName().equalsIgnoreCase(option.name()))) {
                    attributeRepository.saveOption(AttributeOption.builder().referenceId(reference).attributeId(attribute.getId()).name(option.name())
                            .colorHex(option.colorHex()).sortOrder(j).activeCode("ACTV").createdBy("SYSTEM").updatedBy("SYSTEM").build());
                }
            }
        }
    }

    private void seedCategories(List<DemoCategory> categories) {
        Map<String, Long> attributes = attributeRepository.findAll().stream().collect(Collectors.toMap(Attribute::getReferenceId, Attribute::getId));
        Set<Long> withAttributes = attributeRepository.findCategoryAttributes().stream().map(CategoryAttribute::categoryId).collect(Collectors.toSet());
        // A parent stands before its children in the file.
        for (int i = 0; i < categories.size(); i++) {
            DemoCategory wanted = categories.get(i);
            Category category = categoryRepository.findByReferenceId("PCAT-" + wanted.code()).orElse(null);
            if (category == null) {
                Category parent = wanted.parent() == null ? null : categoryRepository.findByReferenceId("PCAT-" + wanted.parent()).orElse(null);
                boolean parentUnusable = wanted.parent() != null && (parent == null || parent.getParentId() != null);
                Long parentId = parent == null ? null : parent.getId();
                if (parentUnusable || categoryRepository.nameTaken(wanted.name(), parentId, null)) {
                    continue;
                }
                category = categoryRepository.save(Category.builder().referenceId("PCAT-" + wanted.code()).parentId(parentId).name(wanted.name())
                        .audienceCode(wanted.audience()).sizeScaleCode(wanted.sizes()).sortOrder(i + 1).activeCode("ACTV").createdBy("SYSTEM").updatedBy("SYSTEM").build());
            }
            if (category.getAudienceCode() == null && category.getSizeScaleCode() == null && (wanted.audience() != null || wanted.sizes() != null)) {
                category.setAudienceCode(wanted.audience());
                category.setSizeScaleCode(wanted.sizes());
                category.setUpdatedBy("SYSTEM");
                categoryRepository.update(category);
            }
            if (!withAttributes.contains(category.getId())) {
                Long id = category.getId();
                attributeRepository.replaceCategoryAttributes(id, wanted.attributes().stream().filter(a -> attributes.containsKey("PATT-" + a.code()))
                        .map(a -> new CategoryAttribute(id, attributes.get("PATT-" + a.code()), "PATT-" + a.code(), a.required())).toList());
            }
        }
    }

    private void seedProduct(DemoProduct wanted, List<Long> options) {
        Category shelf = categoryRepository.findByReferenceId("PCAT-" + wanted.category()).orElse(null);
        Product existing = productRepository.findByReferenceId(wanted.reference()).orElse(null);
        if (existing != null) {
            if (shelf != null) {
                refine(existing, shelf, options);
            }
            addAudienceAndSizes(wanted);
            addImage(existing, wanted.reference());
            return;
        }
        if (shelf == null || productRepository.skuTaken(wanted.seller(), wanted.sku(), null)) {
            return;
        }
        Product product = productRepository.save(Product.builder().referenceId(wanted.reference()).sellerPartyReferenceId(wanted.seller())
                .sellerName(wanted.sellerName()).categoryId(shelf.getId()).sku(wanted.sku()).name(wanted.name()).description(wanted.description())
                .price(rupees(wanted.price())).currencyCode("INR").lowStockThreshold(wanted.lowStock()).statusCode(wanted.status()).audienceCode(wanted.audience())
                .createdBy("SYSTEM").updatedBy("SYSTEM").build());
        attributeRepository.replaceProductOptions(product.getId(), options);
        if (wanted.stock() > 0) {
            stock(product.getId(), wanted.sizes(), wanted.stock());
        }
        addImage(product, wanted.reference());
        log.info("Seeded demo product {}", wanted.reference());
    }

    /** The demo catalogue was priced in dollars. The same sum as in V7. */
    private static BigDecimal rupees(BigDecimal dollars) {
        return dollars.multiply(new BigDecimal("8.5")).setScale(0, RoundingMode.HALF_UP).multiply(BigDecimal.TEN).subtract(BigDecimal.ONE);
    }

    private void stock(Long productId, Map<String, Integer> sizes, int units) {
        if (sizes == null) {
            productRepository.adjustStock(productId, null, units, "SYSTEM");
            productRepository.addMovement(productId, null, ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), units, "RECEIVED", "First delivery", "SYSTEM", null);
            return;
        }
        addSizes(productId, sizes.keySet());
        sizes.forEach((size, count) -> {
            if (count > 0) {
                productRepository.adjustStock(productId, size, count, "SYSTEM");
                productRepository.addMovement(productId, size, ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), count, "RECEIVED", "First delivery", "SYSTEM", null);
            }
        });
    }

    private void addSizes(Long productId, Collection<String> sizes) {
        sizes.forEach(size -> productRepository.addSize(productId, size));
    }

    /** Demo products from before there were audiences and sizes get both, once. What is in stock is counted again, size by size. */
    private void addAudienceAndSizes(DemoProduct wanted) {
        Product product = productRepository.findByReferenceId(wanted.reference()).orElseThrow();
        if (product.getAudienceCode() == null && wanted.audience() != null) {
            product.setAudienceCode(wanted.audience());
            product.setUpdatedBy("SYSTEM");
            productRepository.update(product);
        }
        int units = product.getStockQuantity();
        if (wanted.sizes() == null || !productRepository.findSizes(List.of(product.getId())).isEmpty()) {
            return;
        }
        if (units > 0) {
            productRepository.adjustStock(product.getId(), null, -units, "SYSTEM");
            productRepository.addMovement(product.getId(), null, ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), -units, "CORRECTION", "Counted again by size", "SYSTEM", null);
        }
        addSizes(product.getId(), wanted.sizes().keySet());
        int planned = wanted.sizes().values().stream().mapToInt(Integer::intValue).sum();
        int left = units;
        List<String> sizes = List.copyOf(wanted.sizes().keySet());
        for (int i = 0; i < sizes.size() && left > 0; i++) {
            int count = i == sizes.size() - 1 || planned == 0 ? left : Math.min(left, Math.round((float) units * wanted.sizes().get(sizes.get(i)) / planned));
            if (count > 0) {
                productRepository.adjustStock(product.getId(), sizes.get(i), count, "SYSTEM");
                productRepository.addMovement(product.getId(), sizes.get(i), ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), count, "CORRECTION", "Counted again by size", "SYSTEM", null);
                left -= count;
            }
        }
    }

    /** Gives a demo product its subcategory and options, if it still sits in the top category it started in and has no options. */
    private void refine(Product product, Category shelf, List<Long> options) {
        Long top = shelf.getParentId() == null ? shelf.getId() : shelf.getParentId();
        boolean nothingToAdd = options.isEmpty() && shelf.getId().equals(top);
        if (nothingToAdd || !product.getCategoryId().equals(top) || !attributeRepository.findDetails(List.of(product.getId())).isEmpty()) {
            return;
        }
        product.setCategoryId(shelf.getId());
        product.setUpdatedBy("SYSTEM");
        productRepository.update(product);
        attributeRepository.replaceProductOptions(product.getId(), options);
        log.info("Added details to demo product {}", product.getReferenceId());
    }

    private void addImage(Product product, String ref) {
        if (!productImageRepository.findReferences(List.of(product.getId())).isEmpty()) {
            return;
        }
        for (String picture : List.of(ref, ref + "-2")) {
            try (InputStream file = getClass().getResourceAsStream("/demo-images/" + picture + ".webp")) {
                if (file != null) {
                    productImageRepository.add(product.getId(), picture + "-PHOTO", "image/webp", file.readAllBytes(), "SYSTEM");
                }
            } catch (IOException ex) {
                log.warn("No picture for demo product {}: {}", ref, ex.getMessage());
            }
        }
    }
}
