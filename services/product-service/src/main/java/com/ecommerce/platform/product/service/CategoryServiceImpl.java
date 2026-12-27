package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.domain.ProductRules;
import com.ecommerce.platform.product.constants.SizeScale;
import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import com.ecommerce.platform.product.domain.Attribute;
import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.domain.CategoryAttribute;
import com.ecommerce.platform.product.dto.request.CategoryAttributeLink;
import com.ecommerce.platform.product.dto.request.SaveCategoryRequest;
import com.ecommerce.platform.product.dto.response.CategoryResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.repository.AttributeRepository;
import com.ecommerce.platform.product.repository.CategoryRepository;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private CategoryRepository categoryRepository;
    private AttributeRepository attributeRepository;

    @Override
    @Transactional
    public CategoryResponse save(SaveCategoryRequest request) {
        boolean isNew = request.getReferenceId() == null || request.getReferenceId().isBlank();
        String user = Caller.current().subject();
        Category category = isNew
                ? Category.builder().referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.CATEGORY)).createdBy(user).build()
                : categoryRepository.findByReferenceId(request.getReferenceId()).orElseThrow(() -> ProductException.notFound("This category does not exist."));
        String name = request.getName().trim();
        category.setParentId(findParentId(request.getParentReferenceId(), category));
        if (categoryRepository.nameTaken(name, category.getParentId(), category.getId())) {
            throw ProductException.conflict("There is already a category called " + name + ".");
        }
        category.setName(name);
        category.setDescription(request.getDescription());
        category.setSortOrder(request.getSortOrder() == null ? 0 : request.getSortOrder());
        if (request.getAudienceCode() != null) {
            category.setAudienceCode(request.getAudienceCode().isEmpty() ? null : request.getAudienceCode());
        }
        if (request.getSizeScaleCode() != null) {
            category.setSizeScaleCode(request.getSizeScaleCode().isEmpty() ? null : request.getSizeScaleCode());
        }
        category.setActiveCode(request.getActiveCode() == null ? "ACTV" : request.getActiveCode());
        category.setUpdatedBy(user);
        if (isNew) {
            category.setId(categoryRepository.save(category).getId());
        } else {
            if (request.getVersion() == null) {
                throw ProductException.invalid("The category version is missing.");
            }
            category.setVersion(request.getVersion());
            categoryRepository.update(category);
        }
        if (request.getAttributes() != null) {
            attributeRepository.replaceCategoryAttributes(category.getId(), findAttributes(request.getAttributes(), category.getId()));
        }
        String audience = rulesFor(category).audience();
        if ("WOMEN".equals(audience) || "MEN".equals(audience)) {
            categoryRepository.spreadAudience(category.getId(), audience, user);
        }
        return list().stream().filter(c -> c.referenceId().equals(category.getReferenceId())).findFirst().orElseThrow();
    }

    @Override
    public ProductRules rulesFor(Category category) {
        Category parent = category.getParentId() == null ? null
                : categoryRepository.findAll().stream().filter(c -> c.getId().equals(category.getParentId())).findFirst().orElseThrow();
        return rules(category, parent);
    }

    private static ProductRules rules(Category category, Category parent) {
        String audience = category.getAudienceCode() != null || parent == null ? category.getAudienceCode() : parent.getAudienceCode();
        String scale = category.getSizeScaleCode() != null || parent == null ? category.getSizeScaleCode() : parent.getSizeScaleCode();
        return new ProductRules("NONE".equals(audience) ? null : audience, scale == null || "NONE".equals(scale) ? null : SizeScale.valueOf(scale));
    }

    /** Categories have two levels at most. */
    private Long findParentId(String parentReferenceId, Category category) {
        if (parentReferenceId == null || parentReferenceId.isBlank()) {
            return null;
        }
        Category parent = categoryRepository.findByReferenceId(parentReferenceId)
                .orElseThrow(() -> ProductException.invalid("The category above this one does not exist."));
        if (parent.getId().equals(category.getId())) {
            throw ProductException.invalid("A category cannot be placed under itself.");
        }
        if (parent.getParentId() != null) {
            throw ProductException.invalid(parent.getName() + " is a subcategory, so it cannot have subcategories of its own.");
        }
        if (category.getId() != null && categoryRepository.hasChildren(category.getId())) {
            throw ProductException.invalid(category.getName() + " has subcategories, so it cannot become one itself.");
        }
        return parent.getId();
    }

    private List<CategoryAttribute> findAttributes(List<CategoryAttributeLink> links, Long categoryId) {
        if (links.stream().map(CategoryAttributeLink::attributeReferenceId).distinct().count() < links.size()) {
            throw ProductException.invalid("Each attribute can be added only once.");
        }
        Map<String, Long> ids = attributeRepository.findAll().stream().collect(Collectors.toMap(Attribute::getReferenceId, Attribute::getId));
        return links.stream().map(link -> {
            if (!ids.containsKey(link.attributeReferenceId())) {
                throw ProductException.invalid("One of the attributes does not exist.");
            }
            return new CategoryAttribute(categoryId, ids.get(link.attributeReferenceId()), link.attributeReferenceId(), link.required());
        }).toList();
    }

    @Override
    public List<CategoryResponse> list() {
        List<Category> categories = categoryRepository.findAll();
        Map<Long, Category> byId = categories.stream().collect(Collectors.toMap(Category::getId, Function.identity()));
        Map<Long, Long> products = categoryRepository.countProducts();
        Map<Long, Long> children = categories.stream().filter(c -> c.getParentId() != null)
                .collect(Collectors.groupingBy(Category::getParentId, Collectors.counting()));
        Map<Long, List<CategoryAttributeLink>> attributes = attributeRepository.findCategoryAttributes().stream()
                .collect(Collectors.groupingBy(CategoryAttribute::categoryId,
                        Collectors.mapping(a -> new CategoryAttributeLink(a.attributeReferenceId(), a.required()), Collectors.toList())));
        return categories.stream().map(c -> {
            Category parent = c.getParentId() == null ? null : byId.get(c.getParentId());
            ProductRules rules = rules(c, parent);
            return new CategoryResponse(c.getReferenceId(), c.getName(), c.getDescription(), c.getSortOrder(), c.getActiveCode(), c.getVersion(),
                    products.getOrDefault(c.getId(), 0L), parent == null ? null : parent.getReferenceId(), parent == null ? null : parent.getName(),
                    children.getOrDefault(c.getId(), 0L), attributes.getOrDefault(c.getId(), List.of()),
                    c.getAudienceCode(), c.getSizeScaleCode(), rules.audience(), rules.scale() == null ? List.of() : rules.scale().sizes());
        }).toList();
    }
}
