package com.ecommerce.platform.product.repository;

import com.ecommerce.platform.product.domain.Category;

import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface CategoryRepository {

    Category save(Category category);

    void update(Category category);

    Optional<Category> findByReferenceId(String referenceId);

    /** Whether another category under the same parent, or at the top when it is null, has this name. */
    boolean nameTaken(String name, Long parentId, Long exceptId);

    boolean hasChildren(Long id);

    /** Marks every product of this category, and of the children that follow it, as made for women or men. */
    void spreadAudience(Long id, String audienceCode, String updatedBy);

    List<Category> findAll();

    /** Products in each category that are not archived, by category id. */
    Map<Long, Long> countProducts();
}
