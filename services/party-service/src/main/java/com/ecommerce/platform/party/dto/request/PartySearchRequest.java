package com.ecommerce.platform.party.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnore;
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
public class PartySearchRequest {
    private String query;
    private String typeCode;
    private String roleCode;
    private String statusCode;
    private String activeCode;
    private String kycStatus;
    private Integer page;
    private Integer size;
    private String sortBy;
    private String sortDirection;
    private String linkedPartyReferenceId;

    /** Set by the server from the caller's token, never by the client. */
    @JsonIgnore
    private String linkedUserReferenceId;

    public int getPage() {
        return page != null && page >= 0 ? page : 0;
    }

    public int getSize() {
        return size != null && size > 0 ? Math.min(size, 100) : 10;
    }
}
