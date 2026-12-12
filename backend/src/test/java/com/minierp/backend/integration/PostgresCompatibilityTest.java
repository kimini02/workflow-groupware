package com.minierp.backend.integration;

import com.minierp.backend.global.persistence.SqlStore;
import com.minierp.backend.support.PostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.LocalDateTime;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class PostgresCompatibilityTest extends PostgresIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired SqlStore sql;

    @Test
    void nameOrderIsKoreanWithStableIdTies() {
        assertThat(jdbc.queryForList("""
                SELECT id FROM (VALUES (1,'나'),(2,'가'),(3,'Ada'),(4,'다'),(5,'가'),(6,'Zoe')) AS n(id,name)
                ORDER BY name COLLATE workflow_name_order,id
                """, Integer.class)).containsExactly(2, 5, 1, 4, 3, 6);
    }

    @Test
    void nullPlacementMatchesMariaDbInBothDirections() {
        String base = "SELECT id FROM (VALUES (1,NULL::date),(2,DATE '2026-01-02'),(3,DATE '2026-01-01')) AS n(id,d) ";
        assertThat(jdbc.queryForList(base + "ORDER BY d ASC NULLS FIRST,id", Integer.class))
                .containsExactly(1, 3, 2);
        assertThat(jdbc.queryForList(base + "ORDER BY d DESC NULLS LAST,id", Integer.class))
                .containsExactly(2, 3, 1);
    }

    @Test
    void timestampWithoutTimeZonePreservesWallClockAndMicroseconds() {
        LocalDateTime stamp = LocalDateTime.parse("2026-04-06T21:07:29.213456");
        assertThat(sql.rows("SELECT CAST(:stamp AS timestamp(6)) AS stored", Map.of("stamp", stamp)))
                .singleElement().satisfies(row -> assertThat(row.get("stored")).isEqualTo(stamp));
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    void jdbcBoundAccountLookupUsesCaseInsensitiveIndex() {
        jdbc.update("""
                INSERT INTO users (created_at,user_name,user_email,login_id,department_id,position_id)
                SELECT timestamp '2026-01-01 00:00:00', 'Index Fixture', 'Index-' || n || '@example.test',
                       'Index-' || n, 2, 1 FROM generate_series(1, 20000) AS sample(n)
                """);
        // ③ 이전 복구 조회의 기존 단일 회사 실행계획은 같은 표본에서 확인한다.
        jdbc.execute("ANALYZE users");
        assertThat(jdbc.queryForList("EXPLAIN (COSTS OFF) SELECT id FROM users WHERE lower(user_email)=lower(?)",
                String.class, "INDEX-5@EXAMPLE.TEST"))
                .anyMatch(line -> line.contains("Index Scan using idx_users_email_lookup"));
        long tenant = jdbc.queryForObject("""
                INSERT INTO tenants(code,name,status,created_at) VALUES('INDEX2','다른 회사','ACTIVE',?) RETURNING id
                """, Long.class, LocalDateTime.of(2026, 1, 1, 0, 0));
        long dept = jdbc.queryForObject("""
                INSERT INTO departments(tenant_id,name,code,sort_order,active) VALUES(?,'회사','D-0001',0,true) RETURNING id
                """, Long.class, tenant);
        long position = jdbc.queryForObject("""
                INSERT INTO positions(tenant_id,name,rank_order) VALUES(?,'사원',1) RETURNING id
                """, Long.class, tenant);
        jdbc.update("""
                INSERT INTO users(tenant_id,created_at,user_name,user_email,login_id,department_id,position_id)
                SELECT ?,created_at,user_name,user_email,login_id,?,? FROM users WHERE tenant_id=1
                """, tenant, dept, position);
        jdbc.execute("ANALYZE users");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM users WHERE tenant_id=? AND lower(login_id)=lower(?)",
                Long.class, tenant, "INDEX-5")).isEqualTo(1);
        assertThat(jdbc.queryForList("EXPLAIN (COSTS OFF) SELECT id FROM users WHERE tenant_id=? AND lower(login_id)=lower(?)",
                String.class, tenant, "INDEX-5"))
                .anyMatch(line -> line.contains("Index Scan using uk_users_login_id"));
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    void generatedIdStartsBeyondExplicitMigrationSeeds() {
        var id = jdbc.queryForObject("INSERT INTO positions(name,rank_order) VALUES('Sequence fixture',99) RETURNING id",
                Long.class);
        assertThat(id).isGreaterThan(5);
    }

    @Test
    void applicationConnectionUsesFiftySecondLockTimeout() {
        assertThat(jdbc.queryForObject("SHOW lock_timeout", String.class)).isEqualTo("50s");
    }
}
