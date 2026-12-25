package com.ecommerce.platform.identity.util;

import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.Collections;

public final class DataSanitizer {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private DataSanitizer() {
    }

    public static String sanitizeIp(String ip) {
        if (ip == null || ip.isBlank() || "UNKNOWN".equalsIgnoreCase(ip.trim())) {
            return null;
        }
        String trimmed = ip.trim();
        if ("localhost".equalsIgnoreCase(trimmed)) {
            return "127.0.0.1";
        }
        if (trimmed.contains(":") || trimmed.matches("^\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}$")) {
            return trimmed;
        }
        return null;
    }

    public static String sanitizeJson(String json) {
        if (json == null || json.isBlank()) {
            return null;
        }
        String trimmed = json.trim();
        if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
            return trimmed;
        }
        try {
            return OBJECT_MAPPER.writeValueAsString(Collections.singletonMap("message", trimmed));
        } catch (Exception e) {
            return "{\"message\":\"" + trimmed.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r") + "\"}";
        }
    }
}
