package com.minierp.backend.global.tenant;

import com.minierp.backend.global.exception.BusinessException;
import com.minierp.backend.global.exception.ErrorCode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionSynchronizationManager;

public final class TenantContext implements AutoCloseable {
    public static final long INITIAL_TENANT = 1L;
    private static final ThreadLocal<Long> CURRENT = new ThreadLocal<>();
    private final Long previous;

    private TenantContext(long tenantId) {
        previous = CURRENT.get();
        CURRENT.set(tenantId);
    }

    public static TenantContext open(long tenantId) {
        // 진행 중인 물리 트랜잭션의 소속을 도중에 바꾸지 않는다.
        Long current = CURRENT.get();
        if (tenantId <= 0 || (current != null && current != tenantId)
                || (current == null && TransactionSynchronizationManager.isActualTransactionActive())) {
            throw new BusinessException(ErrorCode.INVALID_INPUT_VALUE);
        }
        return new TenantContext(tenantId);
    }

    public static Long findId() {
        return CURRENT.get();
    }

    public static long requireId() {
        Long current = findId();
        if (current == null) {
            throw new BusinessException(ErrorCode.INVALID_INPUT_VALUE);
        }
        return current;
    }

    public static void bind(JdbcTemplate jdbc, long tenantId) {
        jdbc.queryForObject("SELECT set_config('app.tenant_id', ?, true)", String.class, Long.toString(tenantId));
    }

    @Override
    public void close() {
        if (previous == null) {
            CURRENT.remove();
        } else {
            CURRENT.set(previous);
        }
    }
}
