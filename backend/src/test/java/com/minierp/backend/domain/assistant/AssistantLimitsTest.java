package com.minierp.backend.domain.assistant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.minierp.backend.assistanteval.EvalDay;
import com.minierp.backend.domain.assistant.service.AssistantLimitStore;
import com.minierp.backend.global.exception.BusinessException;
import com.minierp.backend.global.exception.ErrorCode;
import com.minierp.backend.global.tenant.TenantContext;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.context.TestPropertySource;

/** 남용·비용 폭주 한도: 질문 길이(400), 1인 하루 질문 수(429), 동시 처리(429). 설정값을 낮춰(하루 3회, 동시 2개) 확인한다. */
@TestPropertySource(properties = { "spring.datasource.hikari.data-source-properties.options=",
        "workflow.ai.daily-limit=3", "workflow.ai.tenant-daily-limit=5", "workflow.ai.max-concurrent=2" })
@ExtendWith(OutputCaptureExtension.class)
class AssistantLimitsTest extends AssistantTestSupport {
    @org.springframework.beans.factory.annotation.Autowired
    AssistantLimitStore limits;

    @Test
    void questionLongerThanTheLimitIsRejectedBeforeAnything() throws Exception {
        long user = userId("김하늘");
        Reply tooLong = chat(user, "가".repeat(301));
        assertThat(tooLong.status()).isEqualTo(400);
        assertThat(tooLong.body().path("error").path("message").asText()).contains("300자");
        assertThat(chat(user, "   ").status()).isEqualTo(400);
        assertThat(chat(user, Map.of("question", "안녕", "history", List.of(Map.of("role", "system", "content", "x")))).status()).isEqualTo(400);
        assertThat(model.requests).isEmpty();
        // 한도를 쓰지도 않는다.
        assertThat(redis.keys("assistant:daily:*")).isEmpty();
        model.then(Msgs.answer("CLARIFY", "NONE", "무엇을요?"));
        assertThat(chat(user, "가".repeat(300)).status()).isEqualTo(200);
    }

    @Test
    void dailyQuestionLimitReturns429OnTheFourthAndResetsTomorrow(CapturedOutput output) throws Exception {
        long user = userId("김하늘");
        for (int i = 0; i < 3; i++) {
            model.then(Msgs.answer("CLARIFY", "NONE", "무엇을요?"));
            assertThat(chat(user, "질문 " + i).status()).isEqualTo(200);
        }
        Reply fourth = chat(user, "네 번째");
        assertThat(fourth.status()).isEqualTo(429);
        assertThat(fourth.body().path("error").path("code").asText()).isEqualTo("ASSISTANT_DAILY_LIMIT");
        assertThat(model.requests).hasSize(3);
        // 남용 감시 로그 한 줄: 사용자 ID·한도 종류·시각만, 질문 내용은 없다.
        assertThat(limitLogLines(output)).singleElement().asString()
                .contains("userId=" + user + " kind=DAILY_LIMIT at=2026-09-23T10:30").doesNotContain("네 번째");
        assertThat(redis.opsForValue().get("assistant:daily:{1}:" + user + ":2026-09-23")).isEqualTo("3");
        // 한도 밖 요청은 DB 기록을 늘리지 않는다.
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM assistant_requests", Map.of(), Integer.class)).isEqualTo(3);
        assertThat(redis.opsForValue().get("assistant:daily:{1}:all:2026-09-23")).isEqualTo("3");
        // 다른 사람은 영향이 없다.
        model.then(Msgs.answer("CLARIFY", "NONE", "무엇을요?"));
        assertThat(chat(userId("박서준"), "질문").status()).isEqualTo(200);
        // 한국 시간 날짜가 바뀌면 다시 쓸 수 있다.
        Instant tomorrow = EvalDay.NOW.plusSeconds(24 * 3600);
        when(clock.instant()).thenReturn(tomorrow);
        when(clock.millis()).thenReturn(tomorrow.toEpochMilli());
        model.then(Msgs.answer("CLARIFY", "NONE", "무엇을요?"));
        assertThat(chat(user, "내일 질문").status()).isEqualTo(200);
        assertThat(redis.opsForValue().get("assistant:daily:{1}:" + user + ":2026-09-24")).isEqualTo("1");
    }

    @Test
    void concurrentLimitReturns429WhileTwoAreRunningAndFreesTheSlotAfterwards(CapturedOutput output) throws Exception {
        CountDownLatch entered = new CountDownLatch(2);
        CountDownLatch release = new CountDownLatch(1);
        FakeModel.Step blocking = (params, timeout) -> {
            entered.countDown();
            release.await(20, TimeUnit.SECONDS);
            return Msgs.answer("CLARIFY", "NONE", "무엇을요?");
        };
        model.thenDo(blocking).thenDo(blocking);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<Reply> first = pool.submit(() -> chat(userId("김하늘"), "첫 질문"));
            Future<Reply> second = pool.submit(() -> chat(userId("박서준"), "둘째 질문"));
            assertThat(entered.await(20, TimeUnit.SECONDS)).isTrue();
            // 두 개가 처리 중인 동안 세 번째는 거절된다("지금 질문이 많아요").
            Reply third = chat(userId("이수진"), "셋째 질문");
            assertThat(third.status()).isEqualTo(429);
            assertThat(third.body().path("error").path("code").asText()).isEqualTo("ASSISTANT_BUSY");
            assertThat(third.body().path("error").path("message").asText()).contains("지금 질문이 많아요");
            assertThat(limitLogLines(output)).singleElement().asString()
                    .contains("userId=" + userId("이수진") + " kind=CONCURRENT_LIMIT").doesNotContain("셋째 질문");
            // 거절된 질문은 하루 한도를 쓰지 않는다.
            assertThat(redis.opsForValue().get("assistant:daily:{1}:" + userId("이수진") + ":2026-09-23")).isNull();
            release.countDown();
            assertThat(first.get(20, TimeUnit.SECONDS).status()).isEqualTo(200);
            assertThat(second.get(20, TimeUnit.SECONDS).status()).isEqualTo(200);
        } finally {
            release.countDown();
            pool.shutdownNow();
        }
        // 끝나면 자리를 돌려받아 다시 받을 수 있다.
        assertThat(redis.opsForZSet().zCard("assistant:inflight")).isZero();
        model.then(Msgs.answer("CLARIFY", "NONE", "무엇을요?"));
        assertThat(chat(userId("이수진"), "다시 질문").status()).isEqualTo(200);
    }

    @Test
    void aSlotLeftBehindByACrashedServerExpiresOnItsOwn() throws Exception {
        // 처리 중이던 서버가 죽어 자리를 돌려주지 못한 상황: 만료 시각이 지난 자리는 새 요청이 들어올 때 정리된다.
        long past = EvalDay.NOW.toEpochMilli() - 1000;
        redis.opsForZSet().add("assistant:inflight", "crashed-1", past);
        redis.opsForZSet().add("assistant:inflight", "crashed-2", past);
        model.then(Msgs.answer("CLARIFY", "NONE", "무엇을요?"));
        assertThat(chat(userId("김하늘"), "질문").status()).isEqualTo(200);
        assertThat(redis.opsForZSet().zCard("assistant:inflight")).isZero();
    }

    private static List<String> limitLogLines(CapturedOutput output) {
        return output.getAll().lines().filter(line -> line.contains("assistant-limit ")).toList();
    }

    @Test
    void tenantTotalStopsAnotherUserBeforeTheModelAndKeepsTheirBudget() throws Exception {
        long first = userId("김하늘");
        long second = userId("박서준");
        for (long user : List.of(first, second, first, second, first)) {
            model.then(Msgs.answer("CLARIFY", "NONE", "무엇을요?"));
            assertThat(chat(user, "확인").status()).isEqualTo(200);
        }
        assertThat(chat(second, "다시 확인").status()).isEqualTo(429);
        assertThat(model.requests).hasSize(5);
        assertThat(redis.opsForValue().get("assistant:daily:{1}:" + second + ":2026-09-23")).isEqualTo("2");
        assertThat(redis.opsForValue().get("assistant:daily:{1}:all:2026-09-23")).isEqualTo("5");
        assertThat(redis.opsForZSet().zCard("assistant:inflight")).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM assistant_requests WHERE tenant_id=1",
                Map.of(), Integer.class)).isEqualTo(5);
    }

    @Test
    void concurrentDailyReservationsStopAtFiveAndDoNotChargeAnotherCompany() throws Exception {
        var pool = Executors.newFixedThreadPool(8);
        var start = new java.util.concurrent.CyclicBarrier(8);
        var answers = new java.util.ArrayList<Future<Boolean>>();
        try {
            for (long actor = 101; actor <= 108; actor++) {
                long user = actor;
                answers.add(pool.submit(() -> {
                    try (var company = TenantContext.open(1L)) {
                        start.await(10, TimeUnit.SECONDS);
                        limits.countToday(user);
                        return true;
                    } catch (BusinessException rejected) {
                        assertThat(rejected.getErrorCode()).isEqualTo(ErrorCode.ASSISTANT_DAILY_LIMIT);
                        return false;
                    }
                }));
            }
            int accepted = 0;
            for (var answer : answers) {
                if (answer.get(15, TimeUnit.SECONDS)) accepted++;
            }
            assertThat(accepted).isEqualTo(5);
        } finally {
            pool.shutdownNow();
        }
        assertThat(redis.keys("assistant:daily:{1}:*")).hasSize(6);
        for (String key : redis.keys("assistant:daily:{1}:*")) {
            assertThat(redis.getExpire(key)).isPositive();
        }
        // Redis 저장소 경계에서만 같은 숫자의 사용자 키를 대조한다.
        try (var company = TenantContext.open(2L)) {
            limits.countToday(101);
        }
        assertThat(redis.opsForValue().get("assistant:daily:{2}:101:2026-09-23")).isEqualTo("1");
        assertThat(redis.opsForValue().get("assistant:daily:{2}:all:2026-09-23")).isEqualTo("1");
        assertThat(redis.opsForValue().get("assistant:daily:{1}:all:2026-09-23")).isEqualTo("5");
    }

    @Test
    void noContextCannotChargeCompanyOneAndInflightIsSharedAcrossCompanies() {
        assertThat(jdbc.queryForObject("SELECT NULLIF(current_setting('app.tenant_id', true), '')",
                Map.of(), String.class)).isNull();
        assertThatThrownBy(() -> limits.countToday(101)).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> limits.acquireSlot(101)).isInstanceOf(BusinessException.class);
        assertThat(redis.keys("assistant:daily:*")).isEmpty();
        String first;
        String second;
        try (var company = TenantContext.open(1L)) {
            first = limits.acquireSlot(101);
            second = limits.acquireSlot(102);
        }
        try (var company = TenantContext.open(2L)) {
            assertThatThrownBy(() -> limits.acquireSlot(103)).isInstanceOfSatisfying(BusinessException.class,
                    e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.ASSISTANT_BUSY));
        } finally {
            limits.release(first);
            limits.release(second);
        }
    }
}
