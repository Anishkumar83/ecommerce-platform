package com.ecommerce.platform.product.seed;

import com.ecommerce.platform.product.domain.Attribute;
import com.ecommerce.platform.product.domain.AttributeOption;
import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.domain.CategoryAttribute;
import com.ecommerce.platform.product.domain.Product;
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

    private boolean enabled;
    private CategoryRepository categoryRepository;
    private AttributeRepository attributeRepository;
    private ProductRepository productRepository;
    private ProductImageRepository productImageRepository;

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
        seedAttributes(catalogue.attributes());
        seedCategories(catalogue.categories());
        Map<String, Long> options = attributeRepository.findAll().stream().flatMap(a -> a.getOptions().stream())
                .collect(Collectors.toMap(AttributeOption::getReferenceId, AttributeOption::getId));
        catalogue.products().forEach(p -> seedProduct(p, p.optionReferences().stream().map(options::get).filter(Objects::nonNull).toList()));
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
                        .sortOrder(i + 1).activeCode("ACTV").createdBy("SYSTEM").updatedBy("SYSTEM").build());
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
            addImage(existing, wanted.reference());
            return;
        }
        if (shelf == null || productRepository.skuTaken(wanted.seller(), wanted.sku(), null)) {
            return;
        }
        Product product = productRepository.save(Product.builder().referenceId(wanted.reference()).sellerPartyReferenceId(wanted.seller())
                .sellerName(wanted.sellerName()).categoryId(shelf.getId()).sku(wanted.sku()).name(wanted.name()).description(wanted.description())
                .price(wanted.price()).currencyCode("USD").lowStockThreshold(wanted.lowStock()).statusCode(wanted.status())
                .createdBy("SYSTEM").updatedBy("SYSTEM").build());
        attributeRepository.replaceProductOptions(product.getId(), options);
        if (wanted.stock() > 0) {
            productRepository.adjustStock(product.getId(), wanted.stock(), "SYSTEM");
            productRepository.addMovement(product.getId(), ReferenceIdGenerator.generate(ReferenceIdPrefix.STOCK_MOVEMENT), wanted.stock(), "RECEIVED", "First delivery", "SYSTEM");
        }
        addImage(product, wanted.reference());
        log.info("Seeded demo product {}", wanted.reference());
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
