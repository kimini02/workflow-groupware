package com.minierp.backend.domain.user.repository;

import com.minierp.backend.domain.user.entity.User;
import com.minierp.backend.domain.user.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select u from User u where u.id = :id")
    Optional<User> findByIdForUpdate(@org.springframework.data.repository.query.Param("id") Long id);
    boolean existsByTenantIdAndUserRole(Long tenantId, UserRole userRole);
    @Query("select (count(u) > 0) from User u where u.tenantId = :tenant and lower(u.loginId) = lower(:value)")
    boolean existsByLoginId(@Param("tenant") long tenant, @Param("value") String loginId);
    @Query("select (count(u) > 0) from User u where u.tenantId = :tenant and lower(u.userEmail) = lower(:value)")
    boolean existsByUserEmail(@Param("tenant") long tenant, @Param("value") String email);

    @Query(value = "SELECT id FROM tenants WHERE lower(code) = lower(:code)", nativeQuery = true)
    Optional<Long> findTenantId(@Param("code") String code);

    @Query("select u from User u where u.tenantId = :tenant and lower(u.loginId) = lower(:value)")
    Optional<User> findByLoginId(@Param("tenant") Long tenant, @Param("value") String loginId);
    @Query("select u from User u where u.tenantId = :tenant and lower(u.userEmail) = lower(:value)")
    Optional<User> findByUserEmail(@Param("tenant") long tenant, @Param("value") String userEmail);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.tenantId = :tenant and lower(u.userEmail) = lower(:value)")
    Optional<User> findByEmailForUpdate(@Param("tenant") long tenant, @Param("value") String email);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.tenantId = :tenant and u.id = :id")
    Optional<User> findAccountForUpdate(@Param("tenant") long tenant, @Param("id") long id);

    boolean existsByTenantIdAndIdAndRecoveryGenerationAndUserPwIsNull(long tenantId, long id, long generation);

    Optional<User> findByTenantIdAndId(long tenantId, long id);
    List<User> findByUserRole(UserRole userRole);
}
