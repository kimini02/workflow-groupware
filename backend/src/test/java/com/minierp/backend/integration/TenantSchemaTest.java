package com.minierp.backend.integration;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.postgresql.util.PSQLException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@Testcontainers
class TenantSchemaTest {
    @Container
    static final PostgreSQLContainer<?> DATABASE = new PostgreSQLContainer<>("postgres:16");

    private static JdbcTemplate jdbc;
    private static long firstUser;
    private static long otherTenant;
    private static long otherUser;
    private static long otherDepartment;
    private static long otherPosition;
    private static List<Reference> originalReferences;

    private record Reference(String table, String name, String definition) {}

    private static List<Reference> references() {
        return jdbc.query("""
                SELECT conrelid::regclass::text, conname, pg_get_constraintdef(oid)
                FROM pg_constraint WHERE contype='f' AND connamespace=current_schema()::regnamespace
                """, (rs, row) -> new Reference(rs.getString(1), rs.getString(2), rs.getString(3)));
    }

    @BeforeAll
    static void upgradePopulatedDatabase() {
        var source = new DriverManagerDataSource(DATABASE.getJdbcUrl(), DATABASE.getUsername(), DATABASE.getPassword());
        jdbc = new JdbcTemplate(source);
        Flyway.configure().dataSource(source).target("10").load().migrate();
        originalReferences = references();
        firstUser = jdbc.queryForObject("""
                INSERT INTO users(created_at,user_name,user_email,login_id,department_id,position_id)
                VALUES(CURRENT_TIMESTAMP,'기존 사용자','Kim@example.test','Kim',2,1) RETURNING id
                """, Long.class);
        jdbc.update("INSERT INTO user_roles(user_id,role_id) VALUES(?,3)", firstUser);
        jdbc.update("INSERT INTO login_id_sequences(hire_year,last_seq) VALUES(2026,12)");
        jdbc.update("INSERT INTO doc_no_sequences(prefix,doc_year,last_seq) VALUES('HR',2026,42)");
        var flyway = Flyway.configure().dataSource(source).target("11").load();
        assertThat(flyway.migrate().migrationsExecuted).isOne();
        flyway.validate();
        assertThat(jdbc.queryForObject("SELECT id FROM tenants", Long.class)).isEqualTo(1L);
        otherTenant = jdbc.queryForObject("""
                INSERT INTO tenants(code,name,status) VALUES('Other','두 번째 회사','ACTIVE') RETURNING id
                """, Long.class);
        otherDepartment = jdbc.queryForObject("""
                INSERT INTO departments(tenant_id,name,code,sort_order,active)
                VALUES(?,'회사','d-0001',0,true) RETURNING id
                """, Long.class, otherTenant);
        otherPosition = jdbc.queryForObject("""
                INSERT INTO positions(tenant_id,name,rank_order) VALUES(?,'사원',1) RETURNING id
                """, Long.class, otherTenant);

        otherUser = jdbc.queryForObject("""
                INSERT INTO users(tenant_id,created_at,user_name,user_email,login_id,department_id,position_id)
                VALUES(?,CURRENT_TIMESTAMP,'사용자','kim@example.test','kim',?,?) RETURNING id
                """, Long.class, otherTenant, otherDepartment, otherPosition);
    }

    private void reject(String state, String constraint, String sql, Object... args) {
        var failure = assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(sql, args));
        var error = (PSQLException) failure.getMostSpecificCause();
        assertThat(error.getSQLState()).isEqualTo(state);
        assertThat(error.getServerErrorMessage().getConstraint()).isEqualTo(constraint);
    }

    @Test
    void migrationRetainsExistingAccountAndLinksAndDefaultsNewWritesToFirstCompany() {
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM users u JOIN user_roles ur ON ur.user_id=u.id
                JOIN roles r ON r.id=ur.role_id JOIN departments d ON d.id=u.department_id
                WHERE u.id=? AND u.login_id='Kim' AND r.code='EMPLOYEE' AND d.code='D-0002'
                  AND u.tenant_id=1 AND ur.tenant_id=1 AND r.tenant_id=1 AND d.tenant_id=1
                """, Integer.class, firstUser)).isOne();
        assertThat(jdbc.queryForObject("""
                INSERT INTO positions(name,rank_order) VALUES('기본 회사 신규 직급',99) RETURNING tenant_id
                """, Long.class)).isEqualTo(1L);
    }

    @Test
    void eachOwnedTableRequiresAnExistingCompanyAndAllOriginalRelationshipsSurvive() {
        var owned = jdbc.queryForList("""
                SELECT table_name FROM information_schema.columns
                WHERE table_schema=current_schema() AND column_name='tenant_id' AND is_nullable='NO' AND data_type='bigint'
                """, String.class);
        assertThat(owned).hasSize(30).doesNotContain("menus", "holidays", "demo_sessions", "tenants");
        var current = references();
        assertThat(current).filteredOn(r -> r.definition().equals("FOREIGN KEY (tenant_id) REFERENCES tenants(id)"))
                .extracting(Reference::table).containsExactlyInAnyOrderElementsOf(owned);
        assertThat(originalReferences).hasSize(47);
        for (var ref : originalReferences) {
            String expected = ref.definition();
            if (!expected.contains("REFERENCES menus(") && !expected.contains("REFERENCES demo_sessions(")) {
                expected = expected.replace("FOREIGN KEY (", "FOREIGN KEY (tenant_id, ").replace("(id)", "(tenant_id, id)");
            }
            assertThat(current).contains(new Reference(ref.table(), ref.name(), expected));
        }
        reject("23503", "positions_tenant_id_fkey",
                "INSERT INTO positions(tenant_id,name,rank_order) VALUES(-1,'없는 회사',1)");
    }

    @Test
    void loginAndEmailAreIndependentlyUniqueWithinCompanyIgnoringCase() {
        String insert = """
                INSERT INTO users(tenant_id,created_at,user_name,user_email,login_id,department_id,position_id)
                VALUES(?,CURRENT_TIMESTAMP,'사용자',?,?,?,?)
                """;
        assertThat(jdbc.queryForList("""
                SELECT id FROM users WHERE lower(login_id)='kim' AND lower(user_email)='kim@example.test' ORDER BY tenant_id
                """, Long.class)).containsExactly(firstUser, otherUser);
        assertThat(jdbc.queryForList("""
                SELECT pg_get_indexdef(indexrelid, 1, true) FROM pg_index
                WHERE indrelid='users'::regclass AND indisunique AND indexprs IS NOT NULL
                """, String.class)).containsExactly("tenant_id", "tenant_id");
        reject("23505", "uk_users_email", insert, otherTenant, "KIM@example.test", "distinct", otherDepartment, otherPosition);
        reject("23505", "uk_users_login_id", insert, otherTenant, "distinct@example.test", "KIM", otherDepartment, otherPosition);
        reject("23505", "uk_tenants_code", "INSERT INTO tenants(code,name,status) VALUES('OTHER','중복','ACTIVE')");
    }

    @Test
    void databaseRejectsForeignDepartmentsRolesAndParentLinks() {
        reject("23503", "fk_users_department", "UPDATE users SET department_id=? WHERE id=?", otherDepartment, firstUser);
        reject("23503", "fk_department_parent", "UPDATE departments SET parent_id=? WHERE id=2", otherDepartment);
        reject("23503", "fk_user_roles_user",
                "INSERT INTO user_roles(tenant_id,user_id,role_id) VALUES(?,?,?)", otherTenant, firstUser,
                jdbc.queryForObject("INSERT INTO roles(tenant_id,code,name,is_system) VALUES(?,'LOCAL','현지',false) RETURNING id",
                        Long.class, otherTenant));
        reject("23503", "fk_users_position", "UPDATE users SET position_id=? WHERE id=?", otherPosition, firstUser);
    }

    @Test
    void companyOwnsCodesRootDepartmentDefaultScheduleAndPositionNames() {
        String role = "INSERT INTO roles(tenant_id,code,name,is_system) VALUES(?,?,'역할',false)";
        String form = """
                INSERT INTO approval_forms(tenant_id,code,name,doc_prefix,allow_line_edit,skip_self,dedupe_approver,fallback_to_upper)
                VALUES(?,?,'휴가','HR',false,true,true,true)
                """;
        String project = """
                INSERT INTO projects(tenant_id,project_key,title,start_date,end_date,status,priority,created_at)
                VALUES(?,?,'프로젝트',CURRENT_DATE,CURRENT_DATE,'PROGRESS','MEDIUM',CURRENT_TIMESTAMP)
                """;
        jdbc.update(role, otherTenant, "chief");
        jdbc.update(form, otherTenant, "leave");
        jdbc.update(project, 1L, "Alpha");
        jdbc.update(project, otherTenant, "alpha");
        reject("23505", "uk_roles_code", role, otherTenant, "CHIEF");
        reject("23505", "uk_approval_forms_code", form, otherTenant, "LEAVE");
        reject("23505", "uk_projects_key", project, otherTenant, "ALPHA");
        reject("23505", "uk_departments_code", """
                INSERT INTO departments(tenant_id,name,code,parent_id,sort_order,active) VALUES(?,'팀','D-0001',?,1,true)
                """, otherTenant, otherDepartment);
        reject("23505", "uk_departments_root", """
                INSERT INTO departments(tenant_id,name,code,sort_order,active) VALUES(?,'새 회사','ROOT2',0,true)
                """, otherTenant);
        reject("23505", "uk_positions_name", "INSERT INTO positions(tenant_id,name,rank_order) VALUES(?,'사원',2)", otherTenant);
        String schedule = """
                INSERT INTO work_schedules(tenant_id,name,start_time,end_time,late_grace_min,is_default)
                VALUES(?,'기본','09:00','18:00',10,true)
                """;
        jdbc.update(schedule, otherTenant);
        reject("23505", "uk_work_schedule_default", schedule, otherTenant);
    }

    @Test
    void documentNumberCanRepeatOnlyInAnotherCompany() {
        long form = jdbc.queryForObject("""
                INSERT INTO approval_forms(tenant_id,code,name,doc_prefix,allow_line_edit,skip_self,dedupe_approver,fallback_to_upper)
                VALUES(?,'REQUEST','신청','HR',false,true,true,true) RETURNING id
                """, Long.class, otherTenant);
        String document = """
                INSERT INTO approval_documents(tenant_id,doc_no,form_id,drafter_id,drafter_dept_id,title,status,created_at)
                VALUES(?,'HR-2026-001',?,?,?,'신청','IN_PROGRESS',CURRENT_TIMESTAMP)
                """;
        jdbc.update(document, 1L, 1L, firstUser, 2L);
        jdbc.update(document, otherTenant, form, otherUser, otherDepartment);
        reject("23505", "uk_approval_documents_no", document, otherTenant, form, otherUser, otherDepartment);
    }

    @Test
    void bothSequenceKeysIncludeCompanyAndPreserveEarlierCounters() {
        String login = """
                INSERT INTO login_id_sequences(tenant_id,hire_year,last_seq) VALUES(?,2026,0)
                ON CONFLICT (tenant_id,hire_year) DO NOTHING
                """;
        String number = """
                INSERT INTO doc_no_sequences(tenant_id,prefix,doc_year,last_seq) VALUES(?,'HR',2026,0)
                ON CONFLICT (tenant_id,prefix,doc_year) DO NOTHING
                """;
        for (String sql : List.of(login, number)) {
            assertThat(jdbc.update(sql, otherTenant)).isOne();
            assertThat(jdbc.update(sql, otherTenant)).isZero();
            assertThat(jdbc.update(sql, 1L)).isZero();
        }
        assertThat(jdbc.queryForList("SELECT last_seq FROM login_id_sequences ORDER BY tenant_id", Integer.class))
                .containsExactly(12, 0);
        assertThat(jdbc.queryForList("SELECT last_seq FROM doc_no_sequences ORDER BY tenant_id", Long.class))
                .containsExactly(42L, 0L);
    }
}
