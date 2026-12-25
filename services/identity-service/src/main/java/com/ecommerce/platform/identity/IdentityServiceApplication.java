package com.ecommerce.platform.identity;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ImportResource;
import org.springframework.context.support.PropertySourcesPlaceholderConfigurer;

@SpringBootApplication(scanBasePackages = {"com.ecommerce.platform.identity", "com.ecommerce.platform.web"})
@ImportResource("classpath:context.xml")
public class IdentityServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(IdentityServiceApplication.class, args);
    }

    /**
     * Lets context.xml's ${...} placeholders (e.g. jwtTokenProvider's secretKey)
     * resolve against the Spring Environment (application.yml + env vars), instead
     * of requiring every XML-wired bean to carry its own hardcoded literal.
     */
    @Bean
    public static PropertySourcesPlaceholderConfigurer propertySourcesPlaceholderConfigurer() {
        return new PropertySourcesPlaceholderConfigurer();
    }
}
