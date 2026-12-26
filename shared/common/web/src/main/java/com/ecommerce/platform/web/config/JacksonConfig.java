package com.ecommerce.platform.web.config;

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.cfg.ConstructorDetector;

/**
 * Makes Jackson 3 build request DTOs through their no-arg constructor. By default it prefers
 * Lombok's all-args constructor, which silently discards every {@code @Builder.Default} value
 * for fields the caller omits (an omitted page size became 0).
 */
@Configuration
public class JacksonConfig {

    @Bean
    public JsonMapperBuilderCustomizer noArgConstructorCustomizer() {
        return builder -> builder.constructorDetector(
                ConstructorDetector.DEFAULT.withAllowImplicitWithDefaultConstructor(false));
    }
}
