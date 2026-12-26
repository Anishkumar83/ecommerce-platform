package com.ecommerce.platform.product.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShopSearchRequest {
    private String query;
    private String categoryReferenceId;
    private Boolean inStockOnly;
    /** NEWEST (the default), PRICE_LOW or PRICE_HIGH. */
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
