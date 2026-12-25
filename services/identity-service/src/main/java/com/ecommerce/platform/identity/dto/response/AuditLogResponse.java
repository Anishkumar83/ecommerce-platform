package com.ecommerce.platform.identity.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditLogResponse {
    private String referenceId;
    private String userReferenceId;
    private String eventCode;
    private String resultCode;
    private String ipAddress;
    private String userAgent;
    private String correlationId;
    private String metadataJson;
    private Instant createdAt;
}
