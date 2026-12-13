package com.minierp.backend.global.batch;

import com.minierp.backend.global.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.function.Supplier;

@Service
@RequiredArgsConstructor
public class BatchExecution {
    private final BatchRunRecorder runs;
    private final Clock clock;

    public record Counts(int processed, int skipped, String message) {}

    @Transactional(propagation = Propagation.NEVER)
    public Map<String, Object> run(String job, LocalDate day, String failureMessage, Supplier<Counts> work) {
        TenantContext.requireId();
        var started = LocalDateTime.now(clock);
        Counts counts;
        try {
            counts = work.get();
        } catch (RuntimeException original) {
            recordFailure(job, day, failureMessage, started, original);
            throw original;
        }
        // 업무 프록시가 이미 커밋했다. 성공 이력의 실패로 FAILED 이력을 다시 쓰면 안 된다.
        return runs.record(job, day, "SUCCESS", counts.processed(), counts.skipped(), counts.message(), started);
    }

    public void recordFailure(String job, LocalDate day, String message, LocalDateTime started,
            RuntimeException original) {
        try {
            runs.record(job, day, "FAILED", 0, 0, message, started);
        } catch (RuntimeException recording) {
            if (original != recording) {
                original.addSuppressed(recording);
            }
        }
    }
}
