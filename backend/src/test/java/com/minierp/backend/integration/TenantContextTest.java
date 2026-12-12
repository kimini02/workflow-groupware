package com.minierp.backend.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.minierp.backend.domain.user.entity.User;
import com.minierp.backend.domain.user.repository.UserRepository;
import com.minierp.backend.global.tenant.TenantContext;
import com.minierp.backend.support.PostgresIntegrationTest;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@AutoConfigureMockMvc
@Import(TenantContextTest.Probe.class)
@TestPropertySource(properties = {"spring.datasource.hikari.maximum-pool-size=1",
        "spring.datasource.hikari.data-source-properties.options=-c application_name=tenant_test"})
class TenantContextTest extends PostgresIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired TransactionTemplate transactions;
    @Autowired UserRepository users;
    @MockitoSpyBean PasswordEncoder encoder;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    @DynamicPropertySource
    static void migrationConnection(DynamicPropertyRegistry registry) {
        // Flyway의 이력 잠금용 연결이 앱의 유일한 연결을 차지하지 않게 한다.
        registry.add("spring.flyway.url", DATABASE::getJdbcUrl);
        registry.add("spring.flyway.user", DATABASE::getUsername);
        registry.add("spring.flyway.password", DATABASE::getPassword);
    }

    private static final String SETTING = "SELECT NULLIF(current_setting('app.tenant_id', true), '')::bigint";
    private static final String password = UUID.randomUUID().toString();
    private static long other;

    @org.springframework.boot.test.context.TestComponent
    @RestController
    static class Probe {
        @Autowired JdbcTemplate jdbc;

        @GetMapping("/api/v1/test/tenant")
        @Transactional(readOnly = true)
        public long tenant() {
            return jdbc.queryForObject(SETTING, Long.class);
        }
    }

    @BeforeAll
    static void accounts(@Autowired JdbcTemplate jdbc, @Autowired PasswordEncoder encoder, @Autowired Clock clock) {
        var now = LocalDateTime.now(clock);
        other = jdbc.queryForObject("""
                INSERT INTO tenants(code,name,status,created_at) VALUES('Beta','두 번째 회사','ACTIVE',?) RETURNING id
                """, Long.class, now);
        long dept = jdbc.queryForObject("""
                INSERT INTO departments(tenant_id,name,code,sort_order,active) VALUES(?,'회사','D-0001',0,true) RETURNING id
                """, Long.class, other);
        long pos = jdbc.queryForObject("""
                INSERT INTO positions(tenant_id,name,rank_order) VALUES(?,'사원',1) RETURNING id
                """, Long.class, other);
        String account = """
                INSERT INTO users(tenant_id,created_at,user_name,user_email,login_id,user_pw,department_id,position_id)
                VALUES(?,?,'사원','same@example.test','Shared',?,?,?)
                """;
        jdbc.update(account, 1L, now, encoder.encode(password), 2L, 1L);
        jdbc.update(account, other, now, encoder.encode(password), dept, pos);
    }

    private JsonNode login(String code, String id, String input, int status) throws Exception {
        var body = mapper.writeValueAsBytes(Map.of("tenantCode", code, "id", id, "password", input));
        var response = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(status)).andReturn().getResponse();
        return mapper.readTree(response.getContentAsByteArray());
    }

    @Test
    void everyRejectedLoginPerformsOnePasswordComparison() throws Exception {
        String[][] attempts = {{"unknown", "Shared"}, {"DEFAULT", "missing"}, {"DEFAULT", "Shared"}};
        long[][] elapsed = new long[3][5];
        for (int round = -1; round < 5; round++) {
            for (int i = 0; i < attempts.length; i++) {
                int k = (i + round + 3) % 3;
                org.mockito.Mockito.clearInvocations(encoder);
                long start = System.nanoTime();
                login(attempts[k][0], attempts[k][1], "wrong", 401);
                if (round >= 0) {
                    elapsed[k][round] = (System.nanoTime() - start) / 1_000_000;
                }
                long comparisons = org.mockito.Mockito.mockingDetails(encoder).getInvocations().stream()
                        .filter(call -> call.getMethod().getName().equals("matches")).count();
                assertThat(comparisons).isOne();
            }
        }
        for (long[] values : elapsed) {
            java.util.Arrays.sort(values);
        }
        System.out.printf("login_failure_median_ms company=%d account=%d password_mismatch=%d%n",
                elapsed[0][2], elapsed[1][2], elapsed[2][2]);
    }

    @Test
    void unknownCompanyUnknownLoginAndWrongPasswordAreIndistinguishable() throws Exception {
        var error = login("DEFAULT", "Shared", "incorrect", 401).get("error");
        assertThat(error.get("code").asText()).isEqualTo("INVALID_CREDENTIALS");
        assertThat(login("Unknown", "Shared", password, 401).get("error")).isEqualTo(error);
        assertThat(login("DEFAULT", "missing", password, 401).get("error")).isEqualTo(error);
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(Map.of("id", "Shared", "password", password))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void databaseUserDeterminesCompanyEvenWithUntrustedHeaderAndOnePooledConnection() throws Exception {
        int pid = jdbc.queryForObject("SELECT pg_backend_pid()", Integer.class);
        var first = login(" deFault ", "shared", password, 200).at("/data/accessToken").asText();
        var second = login("BETA", "Shared", password, 200).at("/data/accessToken").asText();
        for (long id : new long[]{1L, other, 1L, other}) {
            mvc.perform(get("/api/v1/test/tenant")
                            .header("Authorization", "Bearer " + (id == 1 ? first : second))
                            .header("X-Tenant-Id", id == 1 ? other : 1))
                    .andExpect(status().isOk()).andExpect(content().string(Long.toString(id)));
            assertThat(TenantContext.findId()).isNull();
            assertThat(jdbc.queryForObject(SETTING, Long.class)).isNull();
            assertThat(jdbc.queryForObject("SELECT pg_backend_pid()", Integer.class)).isEqualTo(pid);
        }
    }

    @Autowired com.minierp.backend.global.security.JwtTokenProvider jwt;

    @Test
    void aSignedTokenWithoutCompanyOrWithAnotherCompanyRequiresLogin() throws Exception {
        var user = users.findByLoginId(1L, "shared").orElseThrow();
        var key = (javax.crypto.SecretKey) org.springframework.test.util.ReflectionTestUtils.getField(jwt, "key");
        String subject = user.getId().toString();
        String legacy = io.jsonwebtoken.Jwts.builder().subject(subject).claim("ver", user.getTokenVersion())
                .expiration(new java.util.Date(System.currentTimeMillis() + 60000)).signWith(key).compact();
        for (String token : java.util.List.of(legacy, jwt.generateAccessToken(other, subject, user.getTokenVersion()))) {
            mvc.perform(get("/api/v1/test/tenant").header("Authorization", "Bearer " + token))
                    .andExpect(status().isUnauthorized())
                    .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                            .jsonPath("$.error.code").value("TOKEN_REVOKED"));
            assertThat(TenantContext.findId()).isNull();
            assertThat(jdbc.queryForObject(SETTING, Long.class)).isNull();
        }
    }

    @Test
    void missingContextNeverFallsBackToCompanyOne() {
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM information_schema.columns WHERE table_schema=current_schema()
                AND column_name='tenant_id' AND column_default LIKE '%app.tenant_id%'
                """, Integer.class)).isEqualTo(30);
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM information_schema.columns WHERE table_schema=current_schema()
                AND column_name='tenant_id' AND column_default LIKE '1%'
                """, Integer.class)).isZero();
        assertThatThrownBy(() -> transactions.executeWithoutResult(tx ->
                jdbc.update("INSERT INTO positions(name,rank_order) VALUES('회사 없음',1)")))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("tenant_id");
        assertThat(jdbc.queryForObject(SETTING, Long.class)).isNull();
    }

    @Test
    void rollbackAndNonTransactionalReadsDoNotRetainDatabaseSetting() {
        try (var scope = TenantContext.open(other)) {
            assertThat(jdbc.queryForObject(SETTING, Long.class)).isNull();
            transactions.executeWithoutResult(tx -> {
                assertThat(jdbc.queryForObject("""
                        INSERT INTO positions(name,rank_order) VALUES('롤백',1) RETURNING tenant_id
                        """, Long.class)).isEqualTo(other);
                tx.setRollbackOnly();
            });
            assertThat(jdbc.queryForObject(SETTING, Long.class)).isNull();
        }
        assertThat(jdbc.queryForObject("SELECT count(*) FROM positions WHERE name='롤백'", Integer.class)).isZero();
    }

    @Test
    void jpaAndCollectionUseSameTransactionCompany() {
        try (var scope = TenantContext.open(1L)) {
            users.saveAndFlush(User.create("신규", "new-account", "new@example.test", encoder.encode(password), "01", "사원"));
        }
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM users u JOIN user_roles r ON u.id=r.user_id
                WHERE u.login_id='new-account' AND u.tenant_id=1 AND r.tenant_id=1
                """, Integer.class)).isOne();
        assertThat(jdbc.queryForObject(SETTING, Long.class)).isNull();
    }
}
