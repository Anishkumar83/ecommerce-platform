package com.ecommerce.platform.workflow.model.config;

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
public class ActionConfig {
    private String actionCode; // SUBMIT, APPROVE, REJECT, REQUEST_CHANGES, SAVE_DRAFT, RETRY
    private String actionName;
    private String actionType; // PRIMARY, SECONDARY, DANGER, DEFAULT
    private String targetState; // Optional direct target state
    private boolean requiresConfirmation;
    private String confirmationMessage;
    private String permissionRequired;
    private String icon;
}
