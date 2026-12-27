package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import com.ecommerce.platform.product.domain.Attribute;
import com.ecommerce.platform.product.domain.AttributeOption;
import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.domain.CategoryAttribute;
import com.ecommerce.platform.product.dto.request.SaveAttributeRequest;
import com.ecommerce.platform.product.dto.response.AttributeOptionResponse;
import com.ecommerce.platform.product.dto.response.AttributeResponse;
import com.ecommerce.platform.product.dto.response.CategoryAttributeResponse;
import com.ecommerce.platform.product.dto.response.ProductDetailResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.repository.AttributeRepository;
import com.ecommerce.platform.product.repository.CategoryRepository;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Setter
@NoArgsConstructor
public class AttributeServiceImpl implements AttributeService {

    private static final String ACTIVE = "ACTV";

    private AttributeRepository attributeRepository;
    private CategoryRepository categoryRepository;

    @Override
    @Transactional
    public AttributeResponse save(SaveAttributeRequest request) {
        boolean isNew = isBlank(request.referenceId());
        String user = Caller.current().subject();
        List<Attribute> all = attributeRepository.findAll();
        Attribute attribute = isNew
                ? Attribute.builder().referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.ATTRIBUTE)).createdBy(user).options(new ArrayList<>()).build()
                : all.stream().filter(a -> a.getReferenceId().equals(request.referenceId())).findFirst()
                        .orElseThrow(() -> ProductException.notFound("This attribute does not exist."));
        String name = request.name().trim();
        if (all.stream().anyMatch(a -> a != attribute && a.getName().equalsIgnoreCase(name))) {
            throw ProductException.conflict("There is already an attribute called " + name + ".");
        }
        attribute.setName(name);
        attribute.setMultiple(request.multiple());
        attribute.setSortOrder(request.sortOrder() == null ? 0 : request.sortOrder());
        attribute.setActiveCode(request.activeCode() == null ? ACTIVE : request.activeCode());
        attribute.setUpdatedBy(user);
        Collection<AttributeOption> changed = applyOptions(request, attribute, user);
        if (isNew) {
            attribute.setId(attributeRepository.save(attribute));
        } else {
            if (request.version() == null) {
                throw ProductException.invalid("The attribute version is missing.");
            }
            attribute.setVersion(request.version());
            attributeRepository.update(attribute);
        }
        for (AttributeOption option : changed) {
            option.setAttributeId(attribute.getId());
            if (option.getId() == null) {
                attributeRepository.saveOption(option);
            } else {
                attributeRepository.updateOption(option);
            }
        }
        return list().stream().filter(a -> a.referenceId().equals(attribute.getReferenceId())).findFirst().orElseThrow();
    }

    /** Returns the options to save. */
    private static Collection<AttributeOption> applyOptions(SaveAttributeRequest request, Attribute attribute, String user) {
        Set<AttributeOption> changed = new LinkedHashSet<>();
        for (SaveAttributeRequest.Option wanted : request.options() == null ? List.<SaveAttributeRequest.Option>of() : request.options()) {
            AttributeOption option;
            if (isBlank(wanted.referenceId())) {
                option = AttributeOption.builder().referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.ATTRIBUTE_OPTION)).createdBy(user).build();
                attribute.getOptions().add(option);
            } else {
                option = attribute.getOptions().stream().filter(o -> o.getReferenceId().equals(wanted.referenceId())).findFirst()
                        .orElseThrow(() -> ProductException.invalid(wanted.name() + " does not belong to " + attribute.getName() + "."));
            }
            option.setName(wanted.name().trim());
            option.setColorHex(wanted.colorHex());
            option.setSortOrder(changed.size());
            option.setActiveCode(wanted.activeCode() == null ? ACTIVE : wanted.activeCode());
            option.setUpdatedBy(user);
            changed.add(option);
        }
        Set<String> names = new HashSet<>();
        for (AttributeOption option : attribute.getOptions()) {
            if (!names.add(option.getName().toLowerCase())) {
                throw ProductException.conflict(attribute.getName() + " already has an option called " + option.getName() + ".");
            }
        }
        return changed;
    }

    @Override
    public List<AttributeResponse> list() {
        return attributeRepository.findAll().stream()
                .map(a -> new AttributeResponse(a.getReferenceId(), a.getName(), a.isMultiple(), a.getSortOrder(), a.getActiveCode(), a.getVersion(),
                        a.getOptions().stream().map(AttributeServiceImpl::toResponse).toList()))
                .toList();
    }

    @Override
    public List<CategoryAttributeResponse> findForCategory(String categoryReferenceId) {
        Category category = categoryRepository.findByReferenceId(categoryReferenceId)
                .orElseThrow(() -> ProductException.notFound("This category does not exist."));
        Map<Long, Attribute> attributes = attributeRepository.findAll().stream().collect(Collectors.toMap(Attribute::getId, Function.identity()));
        return attached(category).values().stream()
                .filter(link -> isActive(attributes.get(link.attributeId()).getActiveCode()))
                .map(link -> {
                    Attribute a = attributes.get(link.attributeId());
                    return new CategoryAttributeResponse(a.getReferenceId(), a.getName(), a.isMultiple(), link.required(), !link.categoryId().equals(category.getId()),
                            a.getOptions().stream().filter(o -> isActive(o.getActiveCode())).map(AttributeServiceImpl::toResponse).toList());
                }).toList();
    }

    /** What the category has, by attribute id. Its own entry replaces the one of its parent. */
    private Map<Long, CategoryAttribute> attached(Category category) {
        List<CategoryAttribute> all = attributeRepository.findCategoryAttributes();
        Map<Long, CategoryAttribute> attached = new LinkedHashMap<>();
        all.stream().filter(link -> link.categoryId().equals(category.getParentId())).forEach(link -> attached.put(link.attributeId(), link));
        all.stream().filter(link -> link.categoryId().equals(category.getId())).forEach(link -> attached.put(link.attributeId(), link));
        return attached;
    }

    @Override
    @Transactional
    public void chooseOptions(Long productId, Category category, List<String> optionReferenceIds, boolean categoryChanged, boolean onSale) {
        Set<String> current = attributeRepository.findDetails(List.of(productId)).getOrDefault(productId, List.of()).stream()
                .flatMap(d -> d.options().stream()).map(ProductDetailResponse.Option::referenceId).collect(Collectors.toSet());
        Set<String> wanted = optionReferenceIds == null ? current : new HashSet<>(optionReferenceIds);
        boolean changing = optionReferenceIds != null || categoryChanged;
        Map<Long, CategoryAttribute> attached = attached(category);
        List<Long> chosen = new ArrayList<>();
        for (Attribute attribute : attributeRepository.findAll()) {
            CategoryAttribute link = attached.get(attribute.getId());
            List<AttributeOption> picked = attribute.getOptions().stream().filter(o -> wanted.contains(o.getReferenceId())).toList();
            if (picked.isEmpty()) {
                if (onSale && link != null && link.required() && isActive(attribute.getActiveCode())) {
                    throw ProductException.invalid("Choose " + withArticle(attribute.getName()) + " before putting this product on sale.");
                }
                continue;
            }
            if (changing && link == null) {
                throw ProductException.invalid(attribute.getName() + " does not apply to products in " + category.getName() + ".");
            }
            if (changing && !attribute.isMultiple() && picked.size() > 1) {
                throw ProductException.invalid("Choose only one option for " + attribute.getName().toLowerCase() + ".");
            }
            for (AttributeOption option : picked) {
                if (!current.contains(option.getReferenceId()) && !(isActive(attribute.getActiveCode()) && isActive(option.getActiveCode()))) {
                    throw ProductException.invalid(option.getName() + " can no longer be chosen for " + attribute.getName().toLowerCase() + ".");
                }
                chosen.add(option.getId());
            }
        }
        if (chosen.size() < wanted.size()) {
            throw ProductException.invalid("One of the chosen details does not exist.");
        }
        if (optionReferenceIds != null) {
            attributeRepository.replaceProductOptions(productId, chosen);
        }
    }

    private static String withArticle(String name) {
        String lower = name.toLowerCase();
        return ("aeiou".indexOf(lower.charAt(0)) >= 0 ? "an " : "a ") + lower;
    }

    private static AttributeOptionResponse toResponse(AttributeOption o) {
        return new AttributeOptionResponse(o.getReferenceId(), o.getName(), o.getColorHex(), o.getActiveCode());
    }

    private static boolean isActive(String activeCode) {
        return ACTIVE.equals(activeCode);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
