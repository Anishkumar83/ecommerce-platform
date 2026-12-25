package com.ecommerce.platform.workflow.constants;

public final class WorkflowConstants {

    // Workflow Definition Statuses
    public static final String DEF_STATUS_DRAFT = "DRAFT";
    public static final String DEF_STATUS_VALIDATED = "VALIDATED";
    public static final String DEF_STATUS_PUBLISHED = "PUBLISHED";
    public static final String DEF_STATUS_ACTIVE = "ACTIVE";
    public static final String DEF_STATUS_INACTIVE = "INACTIVE";
    public static final String DEF_STATUS_RETIRED = "RETIRED";

    // Workflow Instance Statuses
    public static final String INST_STATUS_NOT_STARTED = "NOT_STARTED";
    public static final String INST_STATUS_IN_PROGRESS = "IN_PROGRESS";
    public static final String INST_STATUS_PAUSED = "PAUSED";
    public static final String INST_STATUS_COMPLETED = "COMPLETED";
    public static final String INST_STATUS_FAILED = "FAILED";
    public static final String INST_STATUS_CANCELLED = "CANCELLED";
    public static final String INST_STATUS_EXPIRED = "EXPIRED";
    public static final String INST_STATUS_COMPENSATING = "COMPENSATING";
    public static final String INST_STATUS_COMPENSATED = "COMPENSATED";

    // Active Statuses
    public static final String ACTIVE = "ACTV";
    public static final String INACTIVE = "INACTV";

    // State Types (STRICTLY STATE - NEVER NODE)
    public static final String STATE_TYPE_INITIAL = "INITIAL";
    public static final String STATE_TYPE_INPUT = "INPUT";
    public static final String STATE_TYPE_SYSTEM_TASK = "SYSTEM_TASK";
    public static final String STATE_TYPE_DECISION = "DECISION";
    public static final String STATE_TYPE_HUMAN_REVIEW = "HUMAN_REVIEW";
    public static final String STATE_TYPE_WAIT = "WAIT";
    public static final String STATE_TYPE_FORK = "FORK";
    public static final String STATE_TYPE_JOIN = "JOIN";
    public static final String STATE_TYPE_TERMINAL_SUCCESS = "TERMINAL_SUCCESS";
    public static final String STATE_TYPE_TERMINAL_REJECT = "TERMINAL_REJECT";

    // Default System User
    public static final String SYSTEM_USER = "SYSTEM";

    private WorkflowConstants() {}
}
