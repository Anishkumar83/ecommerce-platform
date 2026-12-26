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
public class ProductSearchRequest {
    /** Matches name, SKU, seller name or reference. */
    private String query;
    private String categoryReferenceId;
    private String sellerPartyReferenceId;
    private String statusCode;
    /** LOW, OUT, or empty for any. */
    private String stock;
    private Integer page;
    private Integer size;

    public int getPage() {
        return page != null && page >= 0 ? page : 0;
    }

    public int getSize() {
        return size != null && size > 0 ? Math.min(size, 100) : 20;
    }
}
