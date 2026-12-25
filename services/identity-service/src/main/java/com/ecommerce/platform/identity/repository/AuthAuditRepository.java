package com.ecommerce.platform.identity.repository;

import com.ecommerce.platform.data.pagination.PageRequest;
import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.identity.domain.IamAuthAudit;

import java.util.List;

public interface AuthAuditRepository {
    IamAuthAudit save(IamAuthAudit audit);
    List<IamAuthAudit> findByUserReferenceId(String userReferenceId, int limit);
    List<IamAuthAudit> findByAction(String action, int limit);
    PageResult<IamAuthAudit> search(String userReferenceId, String eventCode, PageRequest pageRequest);
}
