package com.minierp.backend.domain.task.service;

import com.minierp.backend.global.batch.BatchExecution;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.*;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class TaskOverdueService {
    static final String JOB = "TASK_OVERDUE";
    private final TaskOverdueWork work;
    private final BatchExecution execution;
    private final Clock clock;
    public Map<String, Object> runToday() {
        var today = LocalDate.now(clock);
        return execution.run(JOB, today, "마감 알림에 실패했습니다. 서버 상태를 확인한 뒤 다시 실행하세요.", () -> {
            var result = work.run(today);
            return new BatchExecution.Counts(result.processed(), result.skipped(), null);
        });
    }
}
