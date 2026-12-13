package com.minierp.backend.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.minierp.backend.domain.user.repository.EmployeeStore;
import com.minierp.backend.global.tenant.TenantContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Future;
import java.util.List;
import java.util.ArrayList;
import com.minierp.backend.domain.user.dto.PasswordResetRequestDto;
import com.minierp.backend.domain.user.entity.User;
import com.minierp.backend.domain.user.repository.UserRepository;
import com.minierp.backend.domain.user.service.AuthService;
import com.minierp.backend.global.service.PasswordResetStoreService;
import com.minierp.backend.support.PostgresIntegrationTest;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

@AutoConfigureMockMvc
@TestPropertySource(properties = {"app.mail.enabled=true", "app.mail.from=workflow@example.test"})
class PasswordResetRecoveryTest extends PostgresIntegrationTest {
    @Container
    static final GenericContainer<?> redis = new GenericContainer<>("redis:7.4-alpine").withExposedPorts(6379);

    @DynamicPropertySource
    static void redisProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.redis.host", redis::getHost);
        registry.add("spring.data.redis.port", () -> redis.getMappedPort(6379));
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserRepository users;
    @Autowired AuthService auth;
    @Autowired PlatformTransactionManager transactions;
    @Autowired PasswordResetStoreService codes;
    @Autowired org.springframework.data.redis.core.StringRedisTemplate cache;

    private String storedCode() {
        return (String) cache.opsForHash().get("pwdreset:user:1:" + user.getId(), "otp");
    }
    @MockitoBean JavaMailSender sender;
    User user;

    private void inCompany(java.util.function.Consumer<org.springframework.transaction.TransactionStatus> work) {
        try (var scope = com.minierp.backend.global.tenant.TenantContext.open(1L)) {
            new TransactionTemplate(transactions).executeWithoutResult(work);
        }
    }

    @BeforeEach
    void account() {
        user = users.saveAndFlush(User.create("Reset Fixture", "reset-" + UUID.randomUUID(),
                UUID.randomUUID() + "@example.test", "unused-fixture-hash", "01", "사원"));
    }

    private PasswordResetRequestDto body() throws Exception {
        return mapper.readValue(mapper.writeValueAsString(Map.of("tenantCode", "DEFAULT", "email", user.getUserEmail())),
                PasswordResetRequestDto.class);
    }

    private org.springframework.mock.web.MockHttpServletResponse request(String email) throws Exception {
        return mvc.perform(post("/api/v1/auth/password/reset/request").contentType("application/json")
                        .content(mapper.writeValueAsString(Map.of("tenantCode", "DEFAULT", "email", email))))
                .andReturn().getResponse();
    }

    @Test
    void matchingAndAbsentRequestsHaveIdenticalResponsesAndOnlyMatchedSendsStoredCode() throws Exception {
        var absent = request(UUID.randomUUID() + "@example.test");
        verifyNoInteractions(sender);
        var matched = request(user.getUserEmail());
        assertThat(matched.getStatus()).isEqualTo(200);
        assertThat(absent.getStatus()).isEqualTo(200);
        assertThat(matched.getContentAsString()).isEqualTo(absent.getContentAsString());
        var message = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender, timeout(2000).times(1)).send(message.capture());
        assertThat(message.getValue().getTo()).containsExactly(user.getUserEmail());
        String code = storedCode();
        assertThat(code).matches("[0-9]{6}");
        assertThat(message.getValue().getText()).contains(code);
    }

    @Test
    void resetMailWaitsForCommitWhileCodeStorageIsUnchanged() throws Exception {
        var request = body();
        inCompany(status -> {
            auth.requestPasswordReset(request);
            assertThat(storedCode()).matches("[0-9]{6}");
            verify(sender, after(100).never()).send(any(SimpleMailMessage.class));
        });
        verify(sender, timeout(2000).times(1)).send(any(SimpleMailMessage.class));
    }

    @Test
    void rolledBackResetDoesNotSendMail() throws Exception {
        var request = body();
        inCompany(status -> {
            auth.requestPasswordReset(request);
            status.setRollbackOnly();
        });
        verify(sender, after(200).never()).send(any(SimpleMailMessage.class));
        // Existing Redis storage is outside the DB transaction and intentionally unchanged.
        assertThat(storedCode()).matches("[0-9]{6}");
    }

    @Test
    void smtpWaitDoesNotHoldResetHttpResponse() throws Exception {
        var entered = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        var finished = new CountDownLatch(1);
        doAnswer(call -> {
            entered.countDown();
            try {
                if (!release.await(10, TimeUnit.SECONDS)) throw new IllegalStateException("fixture gate timed out");
            } finally {
                finished.countDown();
            }
            return null;
        }).when(sender).send(any(SimpleMailMessage.class));
        var executor = Executors.newSingleThreadExecutor();
        try {
            var response = executor.submit(() -> request(user.getUserEmail()));
            assertThat(entered.await(3, TimeUnit.SECONDS)).isTrue();
            assertThat(response.get(2, TimeUnit.SECONDS).getStatus()).isEqualTo(200);
            assertThat(finished.getCount()).isEqualTo(1);
        } finally {
            release.countDown();
            executor.shutdownNow();
            finished.await(2, TimeUnit.SECONDS);
        }
    }

    @Test
    void smtpFailureDoesNotExposeWhetherResetAccountExists() throws Exception {
        doThrow(new MailSendException("fixture SMTP failure")).when(sender).send(any(SimpleMailMessage.class));
        var matched = request(user.getUserEmail());
        var absent = request(UUID.randomUUID() + "@example.test");
        assertThat(matched.getStatus()).isEqualTo(200);
        assertThat(absent.getStatus()).isEqualTo(200);
        assertThat(matched.getContentAsString()).isEqualTo(absent.getContentAsString());
        verify(sender, timeout(2000).times(1)).send(any(SimpleMailMessage.class));
    }

    @Test
    void resetEmailLimitStillRejectsSixthRequestWithoutReplacingCodeOrSending() throws Exception {
        for (int attempt = 0; attempt < 5; attempt++) {
            assertThat(request(user.getUserEmail()).getStatus()).isEqualTo(200);
            verify(sender, timeout(2000).times(attempt + 1)).send(any(SimpleMailMessage.class));
        }
        verify(sender, timeout(2000).times(5)).send(any(SimpleMailMessage.class));
        String before = storedCode();
        var limited = request(user.getUserEmail());
        assertThat(limited.getStatus()).isEqualTo(429);
        assertThat(limited.getContentAsString()).contains("TOO_MANY_REQUESTS");
        assertThat(storedCode()).isEqualTo(before);
        verify(sender, after(100).times(5)).send(any(SimpleMailMessage.class));
    }

    @Autowired JdbcTemplate jdbc;
    @Autowired EmployeeStore employees;
    @Autowired @org.springframework.beans.factory.annotation.Qualifier("accountRecoveryMailExecutor")
    ThreadPoolTaskExecutor queue;

    private JsonNode call(String path, Map<String, String> fields) throws Exception {
        var response = mvc.perform(post("/api/v1/auth/" + path).contentType("application/json")
                        .content(mapper.writeValueAsBytes(fields))).andReturn().getResponse();
        var body = mapper.readTree(response.getContentAsByteArray());
        assertThat(response.getStatus()).isEqualTo(body.hasNonNull("error") ? 401 : 200);
        return body;
    }

    private JsonNode check(String company, String email, String code) throws Exception {
        return call("password/reset/verify", Map.of("tenantCode", company,
                "email", email, "verificationCode", code));
    }

    private JsonNode confirm(String company, String proof) throws Exception {
        String password = "Aa1!" + UUID.randomUUID().toString().substring(0, 12);
        return call("password/reset/confirm", Map.of("tenantCode", company, "resetProof", proof,
                "newPassword", password, "newPasswordConfirm", password));
    }

    private String newProof() throws Exception {
        request(user.getUserEmail());
        String proof = check("DEFAULT", user.getUserEmail(), storedCode()).at("/data/resetProof").asText();
        assertThat(proof.isBlank()).isFalse();
        return proof;
    }

    private <T> List<T> race(int count, Callable<T> task) throws Exception {
        var pool = Executors.newFixedThreadPool(count);
        var barrier = new CyclicBarrier(count);
        try {
            List<Future<T>> pending = new ArrayList<>();
            for (int i = 0; i < count; i++) {
                pending.add(pool.submit(() -> {
                    barrier.await(10, TimeUnit.SECONDS);
                    return task.call();
                }));
            }
            List<T> results = new ArrayList<>();
            for (var future : pending) results.add(future.get(15, TimeUnit.SECONDS));
            return results;
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void oneProofAndOneCommittedPasswordChangeUnderContention() throws Exception {
        String address = user.getUserEmail();
        request(address);
        String code = storedCode();
        var replies = race(4, () -> check("default", address, code));
        assertThat(replies.stream().filter(r -> r.at("/data/resetProof").isTextual()).count()).isOne();
        assertThat(replies.stream().filter(r -> r.at("/error/code").asText().equals("OTP_INVALID")).count())
                .isEqualTo(3);
        String proof = replies.stream().filter(r -> r.at("/data/resetProof").isTextual())
                .findFirst().orElseThrow().at("/data/resetProof").asText();
        var outcomes = race(2, () -> confirm("DEFAULT", proof).at("/error/code").asText());
        assertThat(outcomes).containsExactlyInAnyOrder("", "RESET_PROOF_INVALID");
        assertThat(users.findById(user.getId()).orElseThrow().getTokenVersion()).isEqualTo(user.getTokenVersion() + 1);
    }

    @Test
    void resendAndChangingEmailBackBothInvalidateIssuedProof() throws Exception {
        String first = newProof();
        String second = newProof();
        assertThat(confirm("DEFAULT", first).at("/error/code").asText()).isEqualTo("RESET_PROOF_INVALID");
        try (var scope = TenantContext.open(1L)) {
            for (String mail : List.of(UUID.randomUUID() + "@example.test", user.getUserEmail())) {
                employees.updateEmployee(user.getId(), null, mail, null, null, null, java.time.LocalDateTime.now());
            }
        }
        assertThat(confirm("DEFAULT", second).at("/error/code").asText()).isEqualTo("RESET_PROOF_INVALID");
        assertThat(users.findById(user.getId()).orElseThrow().getTokenVersion()).isEqualTo(user.getTokenVersion());
        assertThat(confirm("default", newProof()).path("success").asBoolean()).isTrue();
    }

    @Test
    void rejectionIsUniformAndFifthMissEndsOnlyThisChallenge() throws Exception {
        String email = user.getUserEmail();
        request(email);
        String correct = storedCode();
        var absent = check("DEFAULT", UUID.randomUUID() + "@example.test", "000000").get("error");
        assertThat(absent.get("code").asText()).isEqualTo("OTP_INVALID");
        assertThat(check("missing", email, "000000").get("error")).isEqualTo(absent);
        for (int i = 1; i <= 5; i++) {
            assertThat(check("DEFAULT", email, "000000").get("error")).isEqualTo(absent);
            assertThat(storedCode() == null).isEqualTo(i == 5);
        }
        assertThat(check("DEFAULT", email, correct).get("error")).isEqualTo(absent);
        newProof();
    }

    @Test
    void sameAddressInTwoCompaniesKeepsChallengesLimitsAndProofsSeparate() throws Exception {
        String email = user.getUserEmail();
        String company = "B" + UUID.randomUUID().toString().substring(0, 8);
        long other = jdbc.queryForObject("""
                INSERT INTO tenants(code,name,status,created_at) VALUES(?,'두 번째','ACTIVE',?) RETURNING id
                """, Long.class, company, java.time.LocalDateTime.now());
        long dept = jdbc.queryForObject("""
                INSERT INTO departments(tenant_id,name,code,sort_order,active) VALUES(?,'회사','D-0001',0,true) RETURNING id
                """, Long.class, other);
        long pos = jdbc.queryForObject("""
                INSERT INTO positions(tenant_id,name,rank_order) VALUES(?,'사원',1) RETURNING id
                """, Long.class, other);
        long second = jdbc.queryForObject("""
                INSERT INTO users(tenant_id,created_at,user_name,user_email,login_id,user_pw,department_id,position_id)
                SELECT ?,created_at,user_name,user_email,login_id,user_pw,?,? FROM users WHERE id=? RETURNING id
                """, Long.class, other, dept, pos, user.getId());
        String proof = newProof();
        assertThat(confirm(company, proof).at("/error/code").asText()).isEqualTo("RESET_PROOF_INVALID");
        for (int i = 0; i < 4; i++) codes.incrementRequestCount(1L, email);
        assertThat(request(email.toUpperCase(java.util.Locale.ROOT)).getStatus()).isEqualTo(429);
        call("password/reset/request", Map.of("tenantCode", company, "email", email));
        String code = (String) cache.opsForHash().get("pwdreset:user:" + other + ":" + second, "otp");
        assertThat(check(company, email, code).at("/data/resetProof").isTextual()).isTrue();
        assertThat(confirm("DEFAULT", proof).path("success").asBoolean()).isTrue();
        assertThat(users.findById(second).orElseThrow().getTokenVersion()).isZero();
        call("find-id/request", Map.of("tenantCode", company, "email", email, "name", user.getUserName()));
        assertThat(cache.hasKey("findid:mail:" + other + ":" + second)).isTrue();
        assertThat(cache.hasKey("findid:mail:1:" + user.getId())).isFalse();
    }

    @Test
    void concurrentFirstRequestsAlwaysHaveExpiryAndNeverRenewIt() throws Exception {
        String email = user.getUserEmail();
        for (boolean reset : List.of(true, false)) {
            String key = (reset ? "pwdreset:req:1:" : "findid:req:1:") + email;
            Callable<Long> hit = () -> reset ? codes.incrementRequestCount(1L, email)
                    : codes.incrementFindIdRequestCount(1L, email);
            var counts = race(8, () -> {
                long n = hit.call();
                assertThat(cache.getExpire(key, TimeUnit.MILLISECONDS)).isBetween(1L, 60000L);
                return n;
            });
            assertThat(counts).containsExactlyInAnyOrder(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L);
            cache.expire(key, java.time.Duration.ofSeconds(20));
            long remaining = cache.getExpire(key, TimeUnit.MILLISECONDS);
            assertThat(hit.call()).isEqualTo(9);
            assertThat(cache.getExpire(key, TimeUnit.MILLISECONDS)).isBetween(1L, remaining);
        }
    }

    @Test
    void queuedMailChecksLatestGenerationAndExpiryBeforeSending() throws Exception {
        var gate = new CountDownLatch(1);
        var waiting = new CountDownLatch(1);
        queue.execute(() -> {
            waiting.countDown();
            try {
                gate.await(15, TimeUnit.SECONDS);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
            }
        });
        assertThat(waiting.await(3, TimeUnit.SECONDS)).isTrue();
        String email = user.getUserEmail();
        var find = Map.of("tenantCode", "DEFAULT", "name", user.getUserName(), "email", email);
        try {
            request(email);
            call("find-id/request", find);
            cache.expire("pwdreset:user:1:" + user.getId(), java.time.Duration.ZERO);
            cache.expire("findid:mail:1:" + user.getId(), java.time.Duration.ZERO);
            verifyNoInteractions(sender);
        } finally {
            gate.countDown();
        }
        queue.submit(() -> {}).get(5, TimeUnit.SECONDS);
        verifyNoInteractions(sender);
        var hold = new CountDownLatch(1);
        queue.execute(() -> {
            try {
                hold.await(15, TimeUnit.SECONDS);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
            }
        });
        try {
            for (int i = 0; i < 2; i++) {
                request(email);
                call("find-id/request", find);
            }
        } finally {
            hold.countDown();
        }
        assertThat(queue.submit((Callable<Long>) TenantContext::findId).get(5, TimeUnit.SECONDS)).isNull();
        var messages = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender, times(2)).send(messages.capture());
        assertThat(messages.getAllValues().get(0).getText().contains(storedCode())).isTrue();
        assertThat(messages.getAllValues().get(1).getText().contains(user.getLoginId())).isTrue();
    }
}
