package com.ecommerce.platform.party.dto.request;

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
public class PartyUserSearchRequest {
    private String partyReferenceId;
    private String userReferenceId;
    private String relationCode;
    private String activeCode;
    private Integer page;
    private Integer size;

    public int getPage() {
        return page != null && page >= 0 ? page : 0;
    }

    public int getSize() {
        return size != null && size > 0 ? Math.min(size, 100) : 10;
    }
}
