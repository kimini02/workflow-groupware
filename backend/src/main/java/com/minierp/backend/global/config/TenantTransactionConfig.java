package com.minierp.backend.global.config;

import com.minierp.backend.global.tenant.TenantContext;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.transaction.TransactionManagerCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.transaction.TransactionExecution;
import org.springframework.transaction.TransactionExecutionListener;

@Configuration(proxyBeanMethods = false)
public class TenantTransactionConfig {
    @Bean
    TransactionManagerCustomizer<JpaTransactionManager> tenantTransactions(ObjectProvider<JdbcTemplate> jdbc) {
        return manager -> manager.addListener(new TransactionExecutionListener() {
            @Override
            public void afterBegin(TransactionExecution tx, Throwable failure) {
                Long id = TenantContext.findId();
                if (failure == null && id != null) {
                    // JPA가 바인딩한 연결에서만 실행해야 JDBC와 Hibernate 양쪽에 같은 기본값이 보인다.
                    TenantContext.bind(jdbc.getObject(), id);
                }
            }
        });
    }
}
