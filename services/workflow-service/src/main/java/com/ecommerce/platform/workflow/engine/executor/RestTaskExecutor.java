package com.ecommerce.platform.workflow.engine.executor;

import com.ecommerce.platform.workflow.dto.response.TaskExecutionResult;
import com.ecommerce.platform.workflow.model.config.ExecutionConfig;
import com.ecommerce.platform.workflow.security.ServiceTokenIssuer;
import com.ecommerce.platform.workflow.util.JsonConverter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Setter
@NoArgsConstructor
public class RestTaskExecutor implements WorkflowTaskExecutor {

    private HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .build();

    private Map<String, String> serviceRegistry = new HashMap<>();
    private ServiceTokenIssuer serviceTokenIssuer;

    @Override
    public boolean supports(String handlerType) {
        return handlerType == null || "REST".equalsIgnoreCase(handlerType) || "HTTP".equalsIgnoreCase(handlerType);
    }

    @Override
    public TaskExecutionResult execute(ExecutionConfig config, Map<String, Object> instanceData, String correlationId) {
        return execute(config, instanceData, correlationId, null);
    }

    @Override
    public TaskExecutionResult execute(ExecutionConfig config, Map<String, Object> instanceData, String correlationId, String idempotencyKey) {
        long startTime = System.currentTimeMillis();
        String serviceCode = config.getServiceCode() != null ? config.getServiceCode().toUpperCase() : "";
        String baseUrl = serviceRegistry.getOrDefault(serviceCode, "http://localhost:8080");

        String rawEndpoint = config.getEndpoint() != null ? config.getEndpoint() : "";
        String resolvedEndpoint = interpolate(rawEndpoint, instanceData);

        String fullUrl = resolvedEndpoint.startsWith("http://") || resolvedEndpoint.startsWith("https://")
                ? resolvedEndpoint
                : (baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl)
                + (resolvedEndpoint.startsWith("/") ? resolvedEndpoint : "/" + resolvedEndpoint);

        int timeoutMs = config.getTimeoutMs() != null && config.getTimeoutMs() > 0 ? config.getTimeoutMs() : 5000;

        try {
            Map<String, Object> payload = resolvePayload(config.getPayloadTemplate(), instanceData);
            String jsonBody = JsonConverter.toJson(payload);

            HttpRequest.Builder reqBuilder = HttpRequest.newBuilder()
                    .uri(URI.create(fullUrl))
                    .timeout(Duration.ofMillis(timeoutMs))
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json");

            if (correlationId != null) {
                reqBuilder.header("X-Correlation-Id", correlationId);
            }

            if (serviceTokenIssuer != null) {
                reqBuilder.header("Authorization", "Bearer " + serviceTokenIssuer.issue());
            }

            if (idempotencyKey != null) {
                reqBuilder.header("Idempotency-Key", idempotencyKey);
                reqBuilder.header("X-Idempotency-Key", idempotencyKey);
            }

            if (config.getHeaders() != null) {
                config.getHeaders().forEach(reqBuilder::header);
            }

            String method = config.getHttpMethod() != null ? config.getHttpMethod().toUpperCase() : "POST";
            if ("POST".equalsIgnoreCase(method)) {
                reqBuilder.POST(HttpRequest.BodyPublishers.ofString(jsonBody));
            } else if ("PUT".equalsIgnoreCase(method)) {
                reqBuilder.PUT(HttpRequest.BodyPublishers.ofString(jsonBody));
            } else {
                reqBuilder.GET();
            }

            log.info("Executing REST system task [service={}, url={}, method={}, idempotencyKey={}]",
                    serviceCode, fullUrl, method, idempotencyKey);
            HttpResponse<String> response = httpClient.send(reqBuilder.build(), HttpResponse.BodyHandlers.ofString());

            long duration = System.currentTimeMillis() - startTime;
            int statusCode = response.statusCode();

            if (statusCode >= 200 && statusCode < 300) {
                Map<String, Object> respMap = JsonConverter.toMap(response.body());
                flattenApiResponseData(respMap);
                log.info("REST system task succeeded in {} ms with status {}", duration, statusCode);
                return TaskExecutionResult.success(respMap, duration);
            } else {
                boolean retryable = statusCode == 408 || statusCode == 429 || statusCode >= 500;
                log.warn("REST system task failed with status {} in {} ms. Retryable: {}", statusCode, duration, retryable);
                return TaskExecutionResult.failure("HTTP_" + statusCode,
                        "Remote service responded with status " + statusCode + ": " + response.body(),
                        retryable, duration);
            }
        } catch (Exception e) {
            long duration = System.currentTimeMillis() - startTime;
            log.error("REST system task error: {}", e.getMessage(), e);
            boolean retryable = !(e instanceof IllegalArgumentException);
            String errCode = (e instanceof java.net.ConnectException || e instanceof java.net.http.HttpConnectTimeoutException)
                    ? "CONNECT_ERROR"
                    : (e instanceof java.net.SocketTimeoutException || e instanceof java.net.http.HttpTimeoutException)
                    ? "TIMEOUT"
                    : (e instanceof IllegalArgumentException ? "INVALID_REQUEST" : "SYSTEM_ERROR");
            return TaskExecutionResult.failure(errCode, e.getMessage(), retryable, duration);
        }
    }

    private String interpolate(String text, Map<String, Object> data) {
        if (text == null || data == null) return text;
        String result = text;
        for (Map.Entry<String, Object> entry : data.entrySet()) {
            if (entry.getValue() != null) {
                result = result.replace("${" + entry.getKey() + "}", entry.getValue().toString());
                result = result.replace("${data." + entry.getKey() + "}", entry.getValue().toString());
            }
        }
        return result;
    }

    /**
     * Every downstream service response follows the shared ApiResponse&lt;T&gt; envelope
     * ({success, code, message, data, executionId, correlationId}). Flatten the nested
     * "data" object's fields into the top level (without overwriting existing keys) so
     * subsequent states' payloadTemplate ${...} interpolation can reference them directly
     * (e.g. ${version}, ${statusCode}) instead of only the opaque ${data} map.
     */
    @SuppressWarnings("unchecked")
    private void flattenApiResponseData(Map<String, Object> respMap) {
        Object data = respMap.get("data");
        if (data instanceof Map) {
            ((Map<String, Object>) data).forEach(respMap::putIfAbsent);
        }
    }

    private Map<String, Object> resolvePayload(Map<String, Object> template, Map<String, Object> data) {
        if (template == null || template.isEmpty()) {
            return data != null ? data : new HashMap<>();
        }
        Map<String, Object> resolved = new HashMap<>();
        for (Map.Entry<String, Object> entry : template.entrySet()) {
            Object val = entry.getValue();
            if (val instanceof String s && s.startsWith("${") && s.endsWith("}")) {
                String key = s.substring(2, s.length() - 1).replace("data.", "");
                resolved.put(entry.getKey(), data != null ? data.get(key) : null);
            } else {
                resolved.put(entry.getKey(), val);
            }
        }
        return resolved;
    }
}
