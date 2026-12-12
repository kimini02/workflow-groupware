package com.minierp.backend.support;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
/**
* Extend for real PostgreSQL tests. Each subclass starts with a new empty database.
* Do not run subclasses in parallel: the inherited container is shared.
* Closing each context prevents cached connections to a stopped container.
*/
@Import(FixedClockTestConfiguration.class)
@SpringBootTest
@ActiveProfiles("postgresql")
// 기존 직접 SQL 픽스처만 단일 회사로 시작한다. 풀 재사용 시험과 prod 검증은 이 값 없이 실행한다.
@TestPropertySource(properties = { "spring.datasource.hikari.data-source-properties.options=-c app.tenant_id=1",
        "app.batches.enabled=false", "INITIAL_ADMIN_LOGIN_ID=", "INITIAL_ADMIN_NAME=",
        "INITIAL_ADMIN_EMAIL=", "INITIAL_ADMIN_PASSWORD=" })
@Testcontainers(disabledWithoutDocker = true)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
public abstract class PostgresIntegrationTest {
    @Container
    protected static final PostgreSQLContainer<?> DATABASE = new PostgreSQLContainer<>("postgres:16")
            .withDatabaseName("workflow_test");
    @DynamicPropertySource
    static void databaseProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", DATABASE::getJdbcUrl);
        registry.add("spring.datasource.username", DATABASE::getUsername);
        registry.add("spring.datasource.password", DATABASE::getPassword);
        registry.add("spring.datasource.driver-class-name", DATABASE::getDriverClassName);
    }
}
