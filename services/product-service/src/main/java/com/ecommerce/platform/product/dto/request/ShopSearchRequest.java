package com.ecommerce.platform.product.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShopSearchRequest {
    private String query;
    private String categoryReferenceId;
    private Boolean inStockOnly;
    /** Options of the same attribute widen the search, different attributes narrow it. */
    @Size(max = 100, message = "Choose at most 100 filters")
    private List<String> optionReferenceIds;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    /** Only products with a deal right now. */
    private Boolean dealsOnly;
    /** Only products somebody bought in the last 30 days. */
    private Boolean soldOnly;
    /** NEWEST (the default), TRENDING (most sold in 30 days), PRICE_LOW, PRICE_HIGH, or DEALS (largest saving). */
    private String sort;
    private Integer page;
    private Integer size;

    public int getPage() {
        return page != null && page >= 0 ? page : 0;
    }

    public int getSize() {
        return size != null && size > 0 ? Math.min(size, 60) : 24;
    }
}
