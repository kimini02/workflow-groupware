package com.minierp.backend.domain.attendance.service;

import com.minierp.backend.global.exception.*;
import com.minierp.backend.global.batch.BatchExecution;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.*;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AbsenceBatchService {
    static final String JOB = "ATTENDANCE_ABSENCE";
    private final AbsenceBatchWork work;
    private final BatchExecution execution;
    private final Clock clock;
    public Map<String, Object> runPreviousDay() {
        return run(LocalDate.now(clock).minusDays(1));
    }

    public Map<String, Object> run(LocalDate date) {
        if (date == null || !date.isBefore(LocalDate.now(clock))) {
            throw new BusinessException(ErrorCode.INVALID_INPUT_VALUE);
        }
        return execution.run(JOB, date, "결근 판정에 실패했습니다. 서버 상태를 확인한 뒤 다시 실행하세요.", () -> {
            var result = work.run(date);
            return new BatchExecution.Counts(result.processed(), result.skipped(), null);
        });
    }
}
