package com.ecommerce.platform.identity.controller;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.dto.request.RevokeSessionRequest;
import com.ecommerce.platform.identity.dto.request.SessionSearchRequest;
import com.ecommerce.platform.identity.dto.response.ApiResponse;
import com.ecommerce.platform.identity.dto.response.PageDto;
import com.ecommerce.platform.identity.dto.response.SessionResponse;
import com.ecommerce.platform.identity.service.SessionService;
import jakarta.validation.Valid;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/v1/sessions")
@Setter
@NoArgsConstructor
public class SessionController {

    private SessionService sessionService;

    @PostMapping("/search")
    @PreAuthorize("hasRole('PLATFORM_ADMIN') or #request.userReferenceId == authentication.principal.referenceId")
    public ApiResponse<PageDto<SessionResponse>> searchSessions(@Valid @RequestBody SessionSearchRequest request) {
        log.debug("REST /sessions/search called for userRef: {}", request.getUserReferenceId());
        PageResult<SessionResponse> pageResult = sessionService.searchSessions(request);
        return ApiResponse.success(PageDto.from(pageResult), "Sessions retrieved successfully");
    }

    @PostMapping("/revoke")
    @PreAuthorize("hasRole('PLATFORM_ADMIN') or #request.userReferenceId == authentication.principal.referenceId")
    public ApiResponse<Void> revokeSession(@Valid @RequestBody RevokeSessionRequest request) {
        log.info("REST /sessions/revoke called for sessionRef: {}", request.getSessionReferenceId());
        sessionService.revokeSession(request.getSessionReferenceId().trim());
        return ApiResponse.success(null, "Session revoked successfully");
    }
}
