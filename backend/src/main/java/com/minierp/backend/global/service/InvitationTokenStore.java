package com.minierp.backend.global.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InvitationTokenStore {
    private final StringRedisTemplate redis;
    private static final String TOKEN_PREFIX = "invitation:";
    private static final String EMAIL_PREFIX = "invitation-email:";
    private static final String USER_PREFIX = "invitation-user:";
    // Replacement and consumption must be atomic, including the per-user active pointer.
    private static final DefaultRedisScript<Long> SAVE = new DefaultRedisScript<>("""
        local old = redis.call('GET', KEYS[1])
        if old then redis.call('DEL', ARGV[3] .. old, ARGV[4] .. old) end
        redis.call('SET', KEYS[1], ARGV[1], 'EX', 86400)
        redis.call('SET', KEYS[2], ARGV[2], 'EX', 86400)
        redis.call('SET', KEYS[3], ARGV[5], 'EX', 86400)
        return 1
        """, Long.class);
    private static final DefaultRedisScript<String> CONSUME = new DefaultRedisScript<>("""
        local id = redis.call('GET', KEYS[1])
        if not id then return nil end
        local active = ARGV[2] .. id
        if redis.call('GET', active) ~= ARGV[1] then
            redis.call('DEL', KEYS[1])
            return nil
        end
        if redis.call('GET', KEYS[2]) ~= ARGV[3] then return nil end
        redis.call('DEL', KEYS[1], KEYS[2], active)
        return id
        """, String.class);
    private static final DefaultRedisScript<Long> REVOKE = new DefaultRedisScript<>("""
        local token = redis.call('GET', KEYS[1])
        if token then
            if redis.call('GET', ARGV[2] .. token) ~= ARGV[3] then return 0 end
            redis.call('DEL', ARGV[1] .. token, ARGV[2] .. token)
        end
        return redis.call('DEL', KEYS[1])
        """, Long.class);
    public void save(long tenant, String token, long userId, String email, long generation) {
        String prefix = TOKEN_PREFIX + tenant + ":";
        String address = EMAIL_PREFIX + tenant + ":";
        redis.execute(SAVE, List.of(USER_PREFIX + tenant + ":" + userId, prefix + token, address + token),
                token, Long.toString(userId), prefix, address, generation + ":" + email);
    }

    public Long owner(long tenant, String token) {
        String id = redis.opsForValue().get(TOKEN_PREFIX + tenant + ":" + token);
        return id == null ? null : Long.valueOf(id);
    }

    public Long consume(long tenant, String token, String email, long generation) {
        String id = redis.execute(CONSUME, List.of(TOKEN_PREFIX + tenant + ":" + token,
                EMAIL_PREFIX + tenant + ":" + token), token, USER_PREFIX + tenant + ":", generation + ":" + email);
        return id == null ? null : Long.valueOf(id);
    }

    // 지연된 이전 이벤트가 같은 주소로 다시 발급한 초대를 지우지 않도록 세대까지 확인한다.
    public void revokeForEmail(long tenant, long userId, String email, long generation) {
        redis.execute(REVOKE, List.of(USER_PREFIX + tenant + ":" + userId),
                TOKEN_PREFIX + tenant + ":", EMAIL_PREFIX + tenant + ":", generation + ":" + email);
    }
}
