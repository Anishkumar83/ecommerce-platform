package com.ecommerce.platform.workflow.model.config;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FieldConfig {
    private String fieldCode;
    private String fieldName;
    private String fieldType; // TEXT, NUMBER, EMAIL, PHONE, SELECT, RADIO, CHECKBOX, TEXTAREA, DATE, FILE_UPLOAD, JSON
    private boolean required;
    private boolean readOnly;
    private Object defaultValue;
    private String placeholder;
    private String tooltip;
    private List<FieldOptionConfig> options;
    private FieldValidationConfig validation;
    private String visibleCondition; // Expression when to display
    private Integer order;
}
