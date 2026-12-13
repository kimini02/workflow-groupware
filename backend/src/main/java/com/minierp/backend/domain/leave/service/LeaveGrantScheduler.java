package com.minierp.backend.domain.leave.service;

import com.minierp.backend.global.batch.TenantBatchRunner;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.batches.enabled", havingValue = "true", matchIfMissing = true)
public class LeaveGrantScheduler {
    private final TenantBatchRunner tenants;
    private final LeaveGrantService service;
    @Scheduled(cron = "0 30 0 * * *", zone = "Asia/Seoul")
    public void grant() {
        tenants.forEachActive(LeaveGrantService.JOB, service::runToday);
    }
}
