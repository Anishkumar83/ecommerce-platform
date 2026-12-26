package com.ecommerce.platform.workflow.dto.response;

/** Workflow runs started and completed on one day. {@code day} is yyyy-MM-dd. */
public record DailyRunCount(String day, long started, long completed) {
}
