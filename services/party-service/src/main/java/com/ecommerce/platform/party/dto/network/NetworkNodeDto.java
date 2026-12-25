package com.ecommerce.platform.party.dto.network;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NetworkNodeDto {
    private String referenceId;
    private String displayName;
    private String legalName;
    private String typeCode; // "PERSON", "ENTITY"
    private String primaryRole;
    private List<String> allRoles;
    private String statusCode;
    private String kycStatus;
    private int userCount;
    private int incomingRelationCount;
    private int outgoingRelationCount;
}
