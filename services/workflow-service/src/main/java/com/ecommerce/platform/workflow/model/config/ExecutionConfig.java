package com.ecommerce.platform.workflow.model.config;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Map;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExecutionConfig {
    private String serviceCode;      // e.g. PARTY_SERVICE, IDENTITY_SERVICE, PAYMENT_SERVICE
    private String operationCode;    // e.g. VALIDATE_KYC, CREATE_PARTY, SEND_NOTIFICATION
    private String endpoint;         // e.g. /api/v1/parties/verify-kyc
    private String httpMethod;       // POST
    private Map<String, String> headers;
    private Map<String, Object> payloadTemplate; // Dynamic template interpolated from instance data
    private String handlerType;      // REST, KAFKA, NOTIFICATION
    private Integer timeoutMs;       // Default 5000ms
}
