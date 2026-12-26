package com.ecommerce.platform.product.service;

import com.ecommerce.platform.product.constants.ReferenceIdPrefix;
import com.ecommerce.platform.product.domain.Category;
import com.ecommerce.platform.product.dto.request.SaveCategoryRequest;
import com.ecommerce.platform.product.dto.response.CategoryResponse;
import com.ecommerce.platform.product.exception.ProductException;
import com.ecommerce.platform.product.repository.CategoryRepository;
import com.ecommerce.platform.product.util.ReferenceIdGenerator;
import com.ecommerce.platform.web.security.Caller;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Setter
@NoArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private CategoryRepository categoryRepository;

    @Override
    @Transactional
    public CategoryResponse save(SaveCategoryRequest request) {
        boolean isNew = request.getReferenceId() == null || request.getReferenceId().isBlank();
        String user = Caller.current().subject();
        Category category = isNew
                ? Category.builder().referenceId(ReferenceIdGenerator.generate(ReferenceIdPrefix.CATEGORY)).createdBy(user).build()
                : categoryRepository.findByReferenceId(request.getReferenceId()).orElseThrow(() -> ProductException.notFound("This category does not exist."));
        String name = request.getName().trim();
        if (categoryRepository.nameTaken(name, category.getId())) {
            throw ProductException.conflict("There is already a category called " + name + ".");
        }
        category.setName(name);
        category.setDescription(request.getDescription());
        category.setSortOrder(request.getSortOrder() == null ? 0 : request.getSortOrder());
        category.setActiveCode(request.getActiveCode() == null ? "ACTV" : request.getActiveCode());
        category.setUpdatedBy(user);
        if (isNew) {
            categoryRepository.save(category);
        } else {
            if (request.getVersion() == null) {
                throw ProductException.invalid("The category version is missing.");
            }
            category.setVersion(request.getVersion());
            categoryRepository.update(category);
        }
        return list().stream().filter(c -> c.referenceId().equals(category.getReferenceId())).findFirst().orElseThrow();
    }

    @Override
    public List<CategoryResponse> list() {
        Map<Long, Long> counts = categoryRepository.countProducts();
        return categoryRepository.findAll().stream()
                .map(c -> new CategoryResponse(c.getReferenceId(), c.getName(), c.getDescription(), c.getSortOrder(), c.getActiveCode(),
                        c.getVersion(), counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }
}
