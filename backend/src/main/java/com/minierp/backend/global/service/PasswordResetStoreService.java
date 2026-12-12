package com.minierp.backend.global.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PasswordResetStoreService {
    private final StringRedisTemplate redis;
    private static final DefaultRedisScript<Long> COUNT = new DefaultRedisScript<>("""
            local n = redis.call('INCR', KEYS[1])
            if n == 1 then redis.call('EXPIRE', KEYS[1], 60) end
            return n
            """, Long.class);
    private static final DefaultRedisScript<Long> ISSUE = new DefaultRedisScript<>("""
            redis.call('DEL', KEYS[1])
            redis.call('HSET', KEYS[1], 'generation', ARGV[1], 'version', ARGV[2], 'otp', ARGV[3])
            return redis.call('EXPIRE', KEYS[1], 300)
            """, Long.class);
    private static final DefaultRedisScript<Long> VERIFY = new DefaultRedisScript<>("""
            local code = redis.call('HGET', KEYS[1], 'otp')
            if not code or redis.call('HGET', KEYS[1], 'version') ~= ARGV[1] then return 0 end
            if code ~= ARGV[2] then
                if redis.call('HINCRBY', KEYS[1], 'failures', 1) >= 5 then redis.call('DEL', KEYS[1]) end
                return 0
            end
            local generation = redis.call('HGET', KEYS[1], 'generation')
            redis.call('HDEL', KEYS[1], 'otp')
            redis.call('HSET', KEYS[1], 'proof', ARGV[3])
            redis.call('EXPIRE', KEYS[1], 900)
            redis.call('SET', KEYS[2], ARGV[4] .. ':' .. generation, 'EX', 900)
            return 1
            """, Long.class);
    private static final DefaultRedisScript<Long> CONSUME = new DefaultRedisScript<>("""
            local generation = redis.call('HGET', KEYS[1], 'generation')
            if not generation or redis.call('GET', KEYS[2]) ~= ARGV[1] .. ':' .. generation
                or redis.call('HGET', KEYS[1], 'version') ~= ARGV[2]
                or redis.call('HGET', KEYS[1], 'proof') ~= ARGV[3] then return 0 end
            redis.call('DEL', KEYS[1], KEYS[2])
            return 1
            """, Long.class);

    public long incrementRequestCount(long tenant, String email) {
        return incrementCount("pwdreset:req:", tenant, email);
    }

    public long incrementFindIdRequestCount(long tenant, String email) {
        return incrementCount("findid:req:", tenant, email);
    }

    private long incrementCount(String prefix, long tenant, String email) {
        String key = prefix + tenant + ":" + email.toLowerCase(Locale.ROOT);
        return redis.execute(COUNT, List.of(key));
    }

    public long getMaxRequestsPerMinute() {
        return 5;
    }

    private String challenge(long tenant, long user) {
        return "pwdreset:user:" + tenant + ":" + user;
    }

    private String proofKey(long tenant, String proof) {
        return "pwdreset:proof:" + tenant + ":" + proof;
    }

    public String saveVerificationCode(long tenant, long user, long version, String code) {
        String generation = UUID.randomUUID().toString();
        redis.execute(ISSUE, List.of(challenge(tenant, user)), generation, Long.toString(version), code);
        return generation;
    }

    public boolean isCurrentCode(long tenant, long user, String generation) {
        var values = redis.opsForHash().multiGet(challenge(tenant, user), List.of("generation", "otp"));
        return generation.equals(values.get(0)) && values.get(1) != null;
    }

    public String verifyAndIssue(long tenant, long user, long version, String code) {
        String proof = UUID.randomUUID().toString();
        Long issued = redis.execute(VERIFY, List.of(challenge(tenant, user), proofKey(tenant, proof)),
                Long.toString(version), code, proof, Long.toString(user));
        return Long.valueOf(1).equals(issued) ? proof : null;
    }

    // 소유자 조회는 잠글 행을 정하기 위한 힌트다. 세대·증명은 행 잠금 후 다시 대조한다.
    public Long findOwner(long tenant, String proof) {
        String value = redis.opsForValue().get(proofKey(tenant, proof));
        return value == null ? null : Long.valueOf(value.split(":", 2)[0]);
    }

    public boolean consume(long tenant, long user, long version, String proof) {
        return Long.valueOf(1).equals(redis.execute(CONSUME,
                List.of(challenge(tenant, user), proofKey(tenant, proof)), Long.toString(user),
                Long.toString(version), proof));
    }

    public String replaceFindIdMail(long tenant, long user) {
        String generation = UUID.randomUUID().toString();
        redis.opsForValue().set("findid:mail:" + tenant + ":" + user, generation, Duration.ofMinutes(5));
        return generation;
    }

    public boolean isCurrentFindId(long tenant, long user, String generation) {
        return generation.equals(redis.opsForValue().get("findid:mail:" + tenant + ":" + user));
    }
}
