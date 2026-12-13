-- 사용자 없는 이력을 조용히 지우지 않는다. 기존 불일치는 마이그레이션 시점에 드러난다.
ALTER TABLE assistant_requests ADD CONSTRAINT fk_assistant_requests_tenant_user
    FOREIGN KEY (tenant_id, user_id) REFERENCES users (tenant_id, id);
