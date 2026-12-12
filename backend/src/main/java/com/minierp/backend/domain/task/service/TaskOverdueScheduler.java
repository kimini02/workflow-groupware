package com.minierp.backend.domain.task.service;

import com.minierp.backend.global.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.batches.enabled", havingValue = "true", matchIfMissing = true)
public class TaskOverdueScheduler {
    private final TaskOverdueService service;
    @Scheduled(cron = "0 0 9 * * *", zone = "Asia/Seoul")
    public void notifyOverdue() {
        try (var scope = TenantContext.open(TenantContext.INITIAL_TENANT)) {
            service.runToday();
        }
    }
}
