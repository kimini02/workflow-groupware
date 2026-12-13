package com.minierp.backend.global.batch;

import com.minierp.backend.global.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
@Slf4j
public class TenantBatchRunner {
    private final JdbcTemplate jdbc;

    // 회사마다 문맥을 먼저 열어야 각 업무와 이력 트랜잭션이 같은 회사 값을 바인딩한다.
    @Transactional(propagation = Propagation.NEVER)
    public void forEachActive(String job, Runnable work) {
        var tenants = jdbc.queryForList("SELECT id FROM tenants WHERE status='ACTIVE' ORDER BY id", Long.class);
        RuntimeException first = null;
        for (long tenant : tenants) {
            try (var scope = TenantContext.open(tenant)) {
                work.run();
            } catch (RuntimeException error) {
                log.error("배치 실행 오류 job={} tenant={} type={}", job, tenant, error.getClass().getSimpleName());
                if (first == null) {
                    first = error;
                } else if (first != error) {
                    first.addSuppressed(error);
                }
            }
        }
        if (first != null) {
            throw first;
        }
    }
}
