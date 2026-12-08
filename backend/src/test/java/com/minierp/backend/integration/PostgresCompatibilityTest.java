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
