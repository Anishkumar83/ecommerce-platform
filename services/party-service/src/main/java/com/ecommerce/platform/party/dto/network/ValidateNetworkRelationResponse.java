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
public class ValidateNetworkRelationResponse {
    private boolean valid;
    private String issues;
    private List<String> allowedRelations;
}
