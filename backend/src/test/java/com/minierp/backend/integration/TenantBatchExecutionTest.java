package com.minierp.backend.integration;

import com.minierp.backend.domain.attendance.service.AbsenceBatchService;
import com.minierp.backend.domain.attendance.service.AttendanceScheduler;
import com.minierp.backend.domain.demo.service.DemoCleanupScheduler;
import com.minierp.backend.domain.demo.service.DemoCleanupService;
import com.minierp.backend.domain.leave.service.LeaveGrantScheduler;
import com.minierp.backend.domain.leave.service.LeaveGrantService;
import com.minierp.backend.domain.task.service.TaskOverdueScheduler;
import com.minierp.backend.domain.task.service.TaskOverdueService;
import com.minierp.backend.global.batch.BatchExecution;
import com.minierp.backend.global.batch.TenantBatchRunner;
import com.minierp.backend.global.exception.BusinessException;
import com.minierp.backend.global.tenant.TenantContext;
import com.minierp.backend.support.PostgresIntegrationTest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.*;

@TestPropertySource(properties = "spring.datasource.hikari.data-source-properties.options=")
class TenantBatchExecutionTest extends PostgresIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired TransactionTemplate tx;
    @Autowired Clock clock;
    @Autowired TenantBatchRunner runner;
    @Autowired BatchExecution execution;
    @Autowired AbsenceBatchService absence;
    @Autowired LeaveGrantService grants;
    @Autowired TaskOverdueService overdue;
    @Autowired DemoCleanupService cleanup;

    private record Run(long company, String job, String status, int processed) {}

    private List<Run> history() {
        return jdbc.query("SELECT tenant_id,job_name,status,processed_count FROM batch_runs ORDER BY id",
                (rs, n) -> new Run(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getInt(4)));
    }

    @BeforeEach
    void noImplicitCompany() {
        assertThat(TenantContext.findId()).isNull();
        assertThat(jdbc.queryForObject("SELECT NULLIF(current_setting('app.tenant_id', true), '')", String.class))
                .isNull();
    }

    @AfterEach
    void reset() {
        jdbc.execute("ALTER TABLE batch_runs DROP CONSTRAINT IF EXISTS fixture_history");
        jdbc.update("DELETE FROM batch_runs");
        jdbc.update("DELETE FROM attendances");
        jdbc.update("DELETE FROM users WHERE login_id='batch-person'");
        jdbc.update("DELETE FROM positions WHERE name='실행 검증'");
        jdbc.update("DELETE FROM tenants WHERE code IN ('BETA','PAUSED')");
        noImplicitCompany();
    }

    private long anotherCompany() {
        jdbc.update("INSERT INTO tenants(code,name,status,created_at) VALUES('PAUSED','중지','INACTIVE',?)",
                LocalDateTime.now(clock));
        return jdbc.queryForObject("""
                INSERT INTO tenants(code,name,status,created_at) VALUES('BETA','두 번째','ACTIVE',?) RETURNING id
                """, Long.class, LocalDateTime.now(clock));
    }

    @Test
    void eachScheduledEntryCreatesOneHistoryPerActiveCompanyWithNoCandidates() {
        long other = anotherCompany();
        // 실제 타사 후보의 가시성은 V2-5 RLS가 담당한다. 여기서는 각 진입점과 이력 소속을 검증한다.
        new AttendanceScheduler(runner, absence).absence();
        new LeaveGrantScheduler(runner, grants).grant();
        new TaskOverdueScheduler(runner, overdue).notifyOverdue();
        new DemoCleanupScheduler(runner, cleanup).cleanup();
        var expected = new ArrayList<Run>();
        for (String job : List.of("ATTENDANCE_ABSENCE", "LEAVE_GRANT", "TASK_OVERDUE", "DEMO_CLEANUP")) {
            expected.add(new Run(1, job, "SUCCESS", 0));
            expected.add(new Run(other, job, "SUCCESS", 0));
        }
        assertThat(history()).containsExactlyElementsOf(expected);
    }

    @Test
    void missingCompanyFailsBeforeBusinessOrHistoryWrites() {
        for (Runnable job : List.<Runnable>of(absence::runPreviousDay, grants::runToday,
                overdue::runToday, cleanup::runOnce)) {
            assertThatThrownBy(job::run).isInstanceOf(BusinessException.class);
        }
        assertThat(history()).isEmpty();
        assertThatThrownBy(this::writeMarker).isInstanceOf(DataIntegrityViolationException.class);
        assertThat(owners()).isEmpty();
    }

    private void writeMarker() {
        jdbc.update("INSERT INTO positions(name,rank_order) VALUES('실행 검증',100)");
    }

    private List<Long> owners() {
        return jdbc.queryForList("SELECT tenant_id FROM positions WHERE name='실행 검증' ORDER BY tenant_id",
                Long.class);
    }

    private void runProbe(RuntimeException failure, List<Long> xids) {
        execution.run("FIXTURE", LocalDate.now(clock), "검증 실패", () -> tx.execute(status -> {
            xids.add(jdbc.queryForObject("SELECT txid_current()", Long.class));
            writeMarker();
            if (failure != null && TenantContext.requireId() == 1) {
                throw failure;
            }
            return new BatchExecution.Counts(1, 0, null);
        }));
    }

    @Test
    void oneInvocationCommitsSeparateWritesAndHistoryInTwoDifferentTransactions() {
        long other = anotherCompany();
        var xids = new ArrayList<Long>();
        runner.forEachActive("FIXTURE", () -> runProbe(null, xids));
        assertThat(xids).hasSize(2).doesNotHaveDuplicates();
        assertThat(owners()).containsExactly(1L, other);
        assertThat(history()).containsExactly(new Run(1, "FIXTURE", "SUCCESS", 1),
                new Run(other, "FIXTURE", "SUCCESS", 1));
    }

    @Test
    void firstBusinessRollsBackButNextCompanyCommitsAndBothHistoriesRemain() {
        long other = anotherCompany();
        var cause = new IllegalStateException("첫 회사 업무 실패");
        var xids = new ArrayList<Long>();
        assertThatThrownBy(() -> runner.forEachActive("FIXTURE", () -> runProbe(cause, xids))).isSameAs(cause);
        assertThat(xids).hasSize(2).doesNotHaveDuplicates();
        assertThat(owners()).containsExactly(other);
        assertThat(history()).containsExactly(new Run(1, "FIXTURE", "FAILED", 0),
                new Run(other, "FIXTURE", "SUCCESS", 1));
    }

    @Test
    void rejectedSuccessHistoryCannotUndoCommittedWorkOrCreateFalseFailure() {
        long other = anotherCompany();
        jdbc.execute("ALTER TABLE batch_runs ADD CONSTRAINT fixture_history CHECK (tenant_id<>1 OR status<>'SUCCESS')");
        assertThatThrownBy(() -> runner.forEachActive("FIXTURE", () -> runProbe(null, new ArrayList<>())))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThat(owners()).containsExactly(1L, other);
        assertThat(history()).containsExactly(new Run(other, "FIXTURE", "SUCCESS", 1));
    }

    @Test
    void bothFailuresPreserveTheBusinessExceptionWithHistoryFailureSuppressed() {
        jdbc.execute("ALTER TABLE batch_runs ADD CONSTRAINT fixture_history CHECK (status<>'FAILED')");
        var cause = new IllegalArgumentException("업무 실패");
        assertThatThrownBy(() -> runner.forEachActive("FIXTURE", () -> runProbe(cause, new ArrayList<>())))
                .isSameAs(cause);
        assertThat(cause.getSuppressed()).singleElement().isInstanceOf(DataIntegrityViolationException.class);
        assertThat(owners()).isEmpty();
        assertThat(history()).isEmpty();
    }

    @Test
    void attendanceCommitSurvivesFailureOfOnlyTheSuccessInsert() {
        var day = LocalDate.now(clock).minusWeeks(1)
                .with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        jdbc.update("""
                INSERT INTO users(tenant_id,created_at,user_name,user_email,user_pw,login_id,department_id,position_id,hire_date)
                VALUES(1,?,'사원','batch@example.test','fixture','batch-person',2,1,?)
                """, day.atStartOfDay(), day.minusDays(1));
        jdbc.execute("ALTER TABLE batch_runs ADD CONSTRAINT fixture_history CHECK (status<>'SUCCESS')");
        try (var company = TenantContext.open(1L)) {
            assertThatThrownBy(() -> absence.run(day)).isInstanceOf(DataIntegrityViolationException.class)
                    .hasMessageContaining("fixture_history");
        }
        assertThat(jdbc.queryForObject("SELECT count(*) FROM attendances WHERE work_date=? AND tenant_id=1",
                Long.class, day)).isOne();
        assertThat(history()).isEmpty();
    }
}
