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
public class FieldValidationConfig {
    private Double min;
    private Double max;
    private Integer minLength;
    private Integer maxLength;
    private String pattern;
    private String customErrorMessage;
}
