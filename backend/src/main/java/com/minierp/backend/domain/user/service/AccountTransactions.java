package com.minierp.backend.domain.user.service;

import com.minierp.backend.global.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.function.Supplier;

@Component
@RequiredArgsConstructor
class AccountTransactions {
    private final PlatformTransactionManager manager;

    // 트랜잭션 시작 시 set_config가 실행되므로 문맥을 먼저 연다.
    <T> T inCompany(long tenantId, Supplier<T> work) {
        try (var scope = TenantContext.open(tenantId)) {
            return new TransactionTemplate(manager).execute(status -> work.get());
        }
    }
}
