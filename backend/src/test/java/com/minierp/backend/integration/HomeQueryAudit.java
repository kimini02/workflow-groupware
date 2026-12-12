package com.minierp.backend.integration;

import com.minierp.backend.global.tenant.TenantContext;
import com.minierp.backend.support.JdbcProbe;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.IdentityHashMap;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

final class HomeQueryAudit implements JdbcProbe.Observer {
    // JdbcProbe가 공백과 대소문자를 정규화한 뒤 이 한 문장만 따로 센다.
    private static final String BIND = "select set_config('app.tenant_id', ?, true)";
    private final IdentityHashMap<Connection, Integer> connections = new IdentityHashMap<>();
    private final List<Execution> executions = new ArrayList<>();

    private record Execution(int connection, boolean autoCommit, boolean transactionActive, boolean tenantKnown, boolean binding,
                             String transaction, String caller) {}

    @Override
    public void before(Statement statement, String sql) throws SQLException {
        var connection = statement.getConnection();
        int lease = connections.computeIfAbsent(connection, ignored -> connections.size() + 1);
        // 쿼리·파라미터 대신 호출 위치만 남겨 인증 정보가 출력되지 않게 한다.
        String caller = StackWalker.getInstance().walk(frames -> frames
                .filter(f -> f.getClassName().startsWith("com.minierp.backend."))
                .filter(f -> !f.getClassName().contains(".support.") && !f.getClassName().contains(".integration."))
                .filter(f -> !f.getClassName().contains(".global.persistence."))
                .map(f -> f.getClassName().substring(f.getClassName().lastIndexOf('.') + 1) + "." + f.getMethodName())
                .findFirst().orElse("unknown"));
        executions.add(new Execution(lease, connection.getAutoCommit(),
                TransactionSynchronizationManager.isActualTransactionActive(), TenantContext.findId() != null,
                BIND.equals(sql), TransactionSynchronizationManager.getCurrentTransactionName(), caller));
    }

    void verify(JdbcProbe.Trace trace) {
        assertThat(executions).hasSameSizeAs(trace.queries);
        executions.forEach(e -> System.out.println("HOME_SQL " + e));
        assertThat(executions).allMatch(e -> e.transactionActive() && !e.autoCommit());
        assertThat(executions).filteredOn(e -> !e.tenantKnown())
                .extracting(Execution::caller).containsExactly("JwtAuthenticationFilter.doFilterInternal");
        assertThat(trace.queries).filteredOn(q -> !BIND.equals(q.sql)).hasSize(14);
        assertThat(trace.queries).filteredOn(q -> BIND.equals(q.sql)).hasSize(2);
        var tenantTransactions = executions.stream()
                .filter(e -> e.tenantKnown() && !e.autoCommit() && !e.binding())
                .map(Execution::connection).distinct().toList();
        assertThat(tenantTransactions).hasSize(2);
        assertThat(executions).filteredOn(Execution::binding)
                .allMatch(e -> e.tenantKnown() && !e.autoCommit())
                .extracting(Execution::connection).containsExactlyInAnyOrderElementsOf(tenantTransactions);
    }
}
