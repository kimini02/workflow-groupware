-- 같은 이메일로 되돌려도 이전 발급 건을 되살리지 않는다.
ALTER TABLE users ADD COLUMN recovery_generation bigint NOT NULL DEFAULT 0;
DROP INDEX idx_users_email_lookup;
