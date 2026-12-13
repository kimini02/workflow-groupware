package com.minierp.backend.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.minierp.backend.domain.user.dto.EmployeeRequests;
import com.minierp.backend.domain.user.dto.RegistrationResult;
import com.minierp.backend.domain.user.entity.User;
import com.minierp.backend.domain.user.entity.UserRole;
import com.minierp.backend.domain.user.repository.UserRepository;
import com.minierp.backend.domain.user.service.EmployeeService;
import com.minierp.backend.domain.user.service.InvitationService;
import com.minierp.backend.global.service.InvitationTokenStore;
import com.minierp.backend.support.PostgresIntegrationTest;
import com.minierp.backend.global.tenant.TenantContext;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@AutoConfigureMockMvc
@TestPropertySource(properties = { "app.mail.enabled=true", "app.mail.from=no-reply@example.test" })
class InvitationLifecycleTest extends PostgresIntegrationTest {
    @Container
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7.4-alpine").withExposedPorts(6379);
    @DynamicPropertySource
    static void redisProperties(DynamicPropertyRegistry r) {
        r.add("spring.data.redis.host", REDIS::getHost);
        r.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
        r.add("spring.data.redis.password", () -> "");
    }

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper mapper;
    @Autowired
    EmployeeService employees;
    @Autowired
    InvitationService invitations;
    @Autowired
    InvitationTokenStore tokens;
    @Autowired
    org.springframework.jdbc.core.JdbcTemplate jdbc;
    @Autowired
    UserRepository users;
    @Autowired
    PasswordEncoder encoder;
    @Autowired
    Clock clock;
    @MockitoBean
    JavaMailSender mail;
    private final List<SimpleMailMessage> sent = new CopyOnWriteArrayList<>();
    private String chiefToken;
    private String password;
    @BeforeEach
    void setUp() throws Exception {
        password = "Aa1!" + UUID.randomUUID().toString().substring(0, 12);
        String login = "chief-" + UUID.randomUUID();
        var chief = User.create("chief", login, login + "@example.test", encoder.encode(password), "01", "관리소장");
        chief.changeRole(UserRole.ADMIN);
        users.saveAndFlush(chief);
        String response = mvc.perform(
                post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("tenantCode", "DEFAULT", "id", login, "password", password))))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        chiefToken = mapper.readTree(response).path("data").path("accessToken").asText();
        sent.clear();
        reset(mail);
        doAnswer(inv -> {
            sent.add(new SimpleMailMessage(inv.getArgument(0)));
            return null;
        }).when(mail).send(any(SimpleMailMessage.class));
    }

    private RegistrationResult register() {
        try (var scope = TenantContext.open(1L)) {
            return employees.register(
                    new EmployeeRequests.Create("초대검증", UUID.randomUUID() + "@example.test", LocalDate.now(clock), 2L, 1L,
                        List.of("EMPLOYEE")));
        }
    }

    private String linkToken(int index) {
        String text = sent.get(index).getText();
        return text.substring(text.indexOf("setupToken=") + 11).split("\\s")[0];
    }

    private void changeEmail(long id, String email) throws Exception {
        mvc.perform(
                patch("/api/v1/users/" + id)
                        .header("Authorization", "Bearer " + chiefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isOk());
    }

    private org.springframework.test.web.servlet.ResultActions setup(String token) throws Exception {
        return mvc.perform(
                post("/api/v1/auth/password/setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("tenantCode", "DEFAULT", "setupToken", token, "newPassword", password))));
    }

    private void invalid(String token) throws Exception {
        setup(token)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("SETUP_TOKEN_INVALID"));
    }

    @Test
    void emailChangeAndResendInvalidateOriginalLink() throws Exception {
        var employee = register();
        String a = linkToken(0);
        String email = UUID.randomUUID() + "@example.test";
        changeEmail(employee.getId(), email);
        employees.invitation(employee.getId());
        String b = linkToken(1);
        assertThat(sent.get(1).getTo()).containsExactly(email);
        invalid(a);
        setup(b).andExpect(status().isOk());
        invalid(b);
    }

    @Test
    void emailChangeInvalidatesLinkEvenWithoutResend() throws Exception {
        var employee = register();
        String a = linkToken(0);
        changeEmail(employee.getId(), UUID.randomUUID() + "@example.test");
        invalid(a);
        assertThat(users.findById(employee.getId()).orElseThrow().getUserPw()).isNull();
    }

    @Test
    void resendAloneInvalidatesPreviousLink() throws Exception {
        var employee = register();
        String a = linkToken(0);
        employees.invitation(employee.getId());
        String b = linkToken(1);
        invalid(a);
        setup(b).andExpect(status().isOk());
    }

    @Test
    void delayedEventForOldEmailDoesNotIssueAnotherLink() throws Exception {
        var employee = register();
        String oldEmail = sent.get(0).getTo()[0];
        changeEmail(employee.getId(), UUID.randomUUID() + "@example.test");
        invitations.send(
                new EmployeeService.InvitationRequested(1L, employee.getId(), oldEmail, 0,
                        new RegistrationResult(employee.getId(), employee.getLoginId())));
        assertThat(sent).hasSize(1);
    }

    @Test
    void concurrentReplacementLeavesExactlyOneUsableToken() throws Exception {
        var employee = register();
        var candidates = new ArrayList<String>();
        for (int i = 0; i < 8; i++) {
            candidates.add(UUID.randomUUID().toString());
        }
        var start = new CyclicBarrier(8);
        var pool = Executors.newFixedThreadPool(8);
        try {
            List<Future<?>> results = new ArrayList<>();
            for (String token : candidates) {
                results.add(pool.submit(() -> {
                    start.await(10, TimeUnit.SECONDS);
                    tokens.save(1L, token, employee.getId(), sent.get(0).getTo()[0], 0);
                    return null;
                }));
            }
            for (var result : results) {
                result.get(20, TimeUnit.SECONDS);
            }
            long usable = candidates.stream().map(token -> tokens.consume(1L, token, sent.get(0).getTo()[0], 0)).filter(Objects::nonNull).count();
            assertThat(usable).isEqualTo(1);
        } finally {
            pool.shutdownNow();
        }
    }

    @Autowired
    org.springframework.transaction.PlatformTransactionManager transactionManager;
    private void inCompanyTransaction(java.util.function.Consumer<org.springframework.transaction.TransactionStatus> action) {
        // MockMvc가 이미 열린 테스트 트랜잭션에 참여하므로 시작 전에 회사부터 정한다.
        try (var scope = TenantContext.open(1L)) {
            new org.springframework.transaction.support.TransactionTemplate(transactionManager).executeWithoutResult(action);
        }
    }

    @Test
    void emailChangeRevokesOnlyAfterCommit() throws Exception {
        var employee = register();
        String a = linkToken(0);
        inCompanyTransaction(tx -> {
            try {
                changeEmail(employee.getId(), UUID.randomUUID() + "@example.test");
            } catch (Exception ex) {
                throw new IllegalStateException(ex);
            }
            assertThat(tokens.owner(1L, a)).isEqualTo(employee.getId());
        });
        invalid(a);
    }

    @Test
    void rolledBackEmailChangePreservesOriginalInvitation() throws Exception {
        var employee = register();
        String a = linkToken(0);
        String oldEmail = sent.get(0).getTo()[0];
        inCompanyTransaction(tx -> {
            try {
                changeEmail(employee.getId(), UUID.randomUUID() + "@example.test");
            } catch (Exception ex) {
                throw new IllegalStateException(ex);
            }
            tx.setRollbackOnly();
        });
        assertThat(users.findById(employee.getId()).orElseThrow().getUserEmail()).isEqualTo(oldEmail);
        setup(a).andExpect(status().isOk());
    }

    @Test
    void delayedDeletionPreservesNewEmailToken() throws Exception {
        var employee = register();
        String oldEmail = sent.get(0).getTo()[0];
        changeEmail(employee.getId(), UUID.randomUUID() + "@example.test");
        employees.invitation(employee.getId());
        String b = linkToken(1);
        tokens.revokeForEmail(1L, employee.getId(), oldEmail, 0);
        setup(b).andExpect(status().isOk());
    }

    @Test
    void tokenBoundToOldEmailCannotSetPasswordEvenBeforeDeletion() throws Exception {
        var employee = register();
        String oldEmail = sent.get(0).getTo()[0];
        changeEmail(employee.getId(), UUID.randomUUID() + "@example.test");
        String stale = UUID.randomUUID().toString();
        // Simulate a token left behind while an after-commit Redis deletion is delayed.
        tokens.save(1L, stale, employee.getId(), oldEmail, 0);
        invalid(stale);
        assertThat(users.findById(employee.getId()).orElseThrow().getUserPw()).isNull();
    }
    @Test
    void registrationMailIncludesGeneratedLoginIdAndSetupLink() throws Exception {
        var response = mvc.perform(post("/api/v1/users")
                        .header("Authorization", "Bearer " + chiefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("name", "등록 메일 검증",
                                "email", UUID.randomUUID() + "@example.test", "hireDate", LocalDate.now(clock).toString(),
                                "departmentId", 2, "positionId", 1, "roleCodes", List.of("EMPLOYEE")))))
                .andExpect(status().isCreated()).andReturn().getResponse();
        var employee = mapper.readTree(response.getContentAsString()).path("data");
        assertThat(sent).hasSize(1);
        assertThat(sent.get(0).getText()).contains("로그인 아이디: " + employee.path("loginId").asText(),
                "http://localhost:5173/password/setup?setupToken=" + linkToken(0));
        assertThat(tokens.owner(1L, linkToken(0))).isEqualTo(employee.path("id").asLong());
    }

    @Test
    void reinvitationApiIncludesSameEmployeeIdAndNewSetupLink() throws Exception {
        var employee = register();
        String original = linkToken(0);
        mvc.perform(post("/api/v1/users/" + employee.getId() + "/invitation")
                        .header("Authorization", "Bearer " + chiefToken))
                .andExpect(status().isOk());
        assertThat(sent).hasSize(2);
        assertThat(sent.get(1).getText()).contains("로그인 아이디: " + employee.getLoginId(),
                "http://localhost:5173/password/setup?setupToken=" + linkToken(1));
        assertThat(sent.get(1).getTo()).containsExactly(users.findById(employee.getId()).orElseThrow().getUserEmail());
        assertThat(linkToken(1)).isNotEqualTo(original);
        assertThat(tokens.owner(1L, original)).isNull();
    }


    @Test
    void registeringWhileSmtpWaitsDoesNotBlockResendOrAddressChange() throws Exception {
        var entered = new java.util.concurrent.CountDownLatch(1);
        var release = new java.util.concurrent.CountDownLatch(1);
        var pool = Executors.newFixedThreadPool(2);
        String address = UUID.randomUUID() + "@example.test";
        doAnswer(call -> {
            var message = new SimpleMailMessage((SimpleMailMessage) call.getArgument(0));
            sent.add(message);
            if (sent.size() == 1) {
                entered.countDown();
                if (!release.await(15, TimeUnit.SECONDS)) throw new IllegalStateException("SMTP fixture timeout");
            }
            return null;
        }).when(mail).send(any(SimpleMailMessage.class));
        try {
            var first = pool.submit(this::register);
            assertThat(entered.await(5, TimeUnit.SECONDS)).isTrue();
            long id = users.findByUserEmail(1L, sent.get(0).getTo()[0]).orElseThrow().getId();
            var concurrent = pool.submit(() -> {
                employees.invitation(id);
                changeEmail(id, address);
                employees.invitation(id);
                return true;
            });
            assertThat(concurrent.get(7, TimeUnit.SECONDS)).isTrue();
            assertThat(first.isDone()).isFalse();
            release.countDown();
            assertThat(first.get(5, TimeUnit.SECONDS).getId()).isEqualTo(id);
            assertThat(sent).hasSize(3);
            invalid(linkToken(0));
            invalid(linkToken(1));
            assertThat(sent.get(2).getTo()).containsExactly(address);
            setup(linkToken(2)).andExpect(status().isOk());
            invalid(linkToken(2));
        } finally {
            release.countDown();
            pool.shutdownNow();
        }
    }

    @Test
    void wrongCompanyCannotConsumeAndDelayedSameAddressEventCannotReplaceLatestLink() throws Exception {
        var employee = register();
        employees.invitation(employee.getId());
        invitations.send(new EmployeeService.InvitationRequested(1L, employee.getId(), sent.get(0).getTo()[0],
                0, new RegistrationResult(employee.getId(), employee.getLoginId())));
        assertThat(sent).hasSize(2);
        jdbc.update("INSERT INTO tenants(code,name,status,created_at) VALUES('OTHER','다른 회사','ACTIVE',?)",
                LocalDateTime.now(clock));
        for (String code : List.of("missing", "OTHER")) {
            mvc.perform(post("/api/v1/auth/password/setup").contentType(MediaType.APPLICATION_JSON)
                            .content(mapper.writeValueAsString(Map.of("tenantCode", code,
                                    "setupToken", linkToken(1), "newPassword", password))))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.error.code").value("SETUP_TOKEN_INVALID"));
        }
        setup(linkToken(1)).andExpect(status().isOk());
    }
}
