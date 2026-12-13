package com.minierp.backend.domain.user.service;

import com.minierp.backend.domain.user.dto.FindIdRequestDto;
import com.minierp.backend.domain.user.dto.FindIdResponseDto;
import com.minierp.backend.domain.user.dto.LoginRequestDto;
import com.minierp.backend.domain.user.dto.LoginResponseDto;
import com.minierp.backend.domain.user.dto.PasswordResetConfirmDto;
import com.minierp.backend.domain.user.dto.PasswordResetConfirmResponseDto;
import com.minierp.backend.domain.user.dto.PasswordResetRequestDto;
import com.minierp.backend.domain.user.dto.PasswordResetRequestResponseDto;
import com.minierp.backend.domain.user.dto.PasswordResetVerifyDto;
import com.minierp.backend.domain.user.dto.PasswordResetVerifyResponseDto;
import com.minierp.backend.domain.user.dto.UserResponseDto;
import com.minierp.backend.domain.user.entity.User;
import com.minierp.backend.domain.user.repository.UserRepository;
import com.minierp.backend.global.exception.BusinessException;
import com.minierp.backend.global.exception.ErrorCode;
import com.minierp.backend.global.security.JwtTokenProvider;
import com.minierp.backend.global.service.PasswordResetStoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.security.SecureRandom;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final SecureRandom verificationCodeRandom = new SecureRandom();
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final PasswordResetStoreService passwordResetStoreService;
    private final ApplicationEventPublisher events;
    private String missingAccountHash;

    @jakarta.annotation.PostConstruct
    void prepareLoginComparison() {
        // 없는 회사·계정도 동일한 인코더 비용을 한 번만 지불한다.
        missingAccountHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    private final AccountTransactions accounts;

    public LoginResponseDto login(LoginRequestDto requestDto) {
        Long tenantId = userRepository.findTenantId(requestDto.tenantCode()).orElse(null);
        User user = tenantId == null ? null : accounts.inCompany(tenantId,
                () -> userRepository.findByLoginId(tenantId, requestDto.id()).orElse(null));
        String stored = user == null ? null : user.getUserPw();
        boolean matches = passwordEncoder.matches(requestDto.password(), stored == null ? missingAccountHash : stored);
        if (tenantId == null || stored == null || !matches) {
            throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
        }
        if (!user.isActive()) {
            throw new BusinessException(ErrorCode.ACCOUNT_INACTIVE);
        }
        String accessToken = jwtTokenProvider.generateAccessToken(user.getTenantId(), String.valueOf(user.getId()), user.getTokenVersion());
        return LoginResponseDto.of(accessToken, jwtTokenProvider.getAccessTokenExpirationSeconds(),
                UserResponseDto.from(user), user.isMustChangePassword());
    }

    public FindIdResponseDto findId(FindIdRequestDto request) {
        Long tenant = userRepository.findTenantId(request.getTenantCode().strip()).orElse(null);
        checkLimit(passwordResetStoreService.incrementFindIdRequestCount(tenant == null ? 0 : tenant, request.getEmail()));
        if (tenant != null) {
            accounts.inCompany(tenant, () -> {
                userRepository.findByEmailForUpdate(tenant, request.getEmail())
                        .filter(user -> !user.isDemoUser() && user.getUserName().equals(request.getName()))
                        .ifPresent(user -> {
                            String generation = passwordResetStoreService.replaceFindIdMail(tenant, user.getId());
                            events.publishEvent(new FindIdMailService.Requested(tenant, user.getId(),
                                    user.getRecoveryGeneration(), generation, user.getUserEmail(), user.getLoginId()));
                        });
                return null;
            });
        }
        return FindIdResponseDto.success();
    }

    private void checkLimit(long count) {
        if (count > passwordResetStoreService.getMaxRequestsPerMinute()) {
            throw new BusinessException(ErrorCode.TOO_MANY_REQUESTS);
        }
    }

    public PasswordResetRequestResponseDto requestPasswordReset(PasswordResetRequestDto request) {
        Long tenant = userRepository.findTenantId(request.getTenantCode().strip()).orElse(null);
        checkLimit(passwordResetStoreService.incrementRequestCount(tenant == null ? 0 : tenant, request.getEmail()));
        if (tenant != null) {
            accounts.inCompany(tenant, () -> {
                userRepository.findByEmailForUpdate(tenant, request.getEmail())
                        .filter(user -> !user.isDemoUser() && user.getUserPw() != null)
                        .ifPresent(user -> {
                            String code = generateVerificationCode();
                            String generation = passwordResetStoreService.saveVerificationCode(
                                    tenant, user.getId(), user.getRecoveryGeneration(), code);
                            events.publishEvent(new PasswordResetMailService.Requested(tenant, user.getId(),
                                    user.getRecoveryGeneration(), generation, user.getUserEmail(), code));
                        });
                return null;
            });
        }
        return PasswordResetRequestResponseDto.success();
    }

    public PasswordResetVerifyResponseDto verifyPasswordReset(PasswordResetVerifyDto request) {
        long tenant = userRepository.findTenantId(request.getTenantCode().strip())
                .orElseThrow(() -> new BusinessException(ErrorCode.OTP_INVALID));
        return accounts.inCompany(tenant, () -> {
            var user = userRepository.findByEmailForUpdate(tenant, request.getEmail())
                    .filter(account -> !account.isDemoUser() && account.getUserPw() != null)
                    .orElseThrow(() -> new BusinessException(ErrorCode.OTP_INVALID));
            String proof = passwordResetStoreService.verifyAndIssue(tenant, user.getId(),
                    user.getRecoveryGeneration(), request.getVerificationCode());
            if (proof == null) {
                throw new BusinessException(ErrorCode.OTP_INVALID);
            }
            return PasswordResetVerifyResponseDto.of(proof);
        });
    }

    public PasswordResetConfirmResponseDto confirmPasswordReset(PasswordResetConfirmDto request) {
        if (!request.getNewPassword().equals(request.getNewPasswordConfirm())) {
            throw new BusinessException(ErrorCode.PASSWORD_POLICY_VIOLATION, "비밀번호 확인이 일치하지 않습니다.");
        }
        validatePasswordPolicy(request.getNewPassword());
        long tenant = userRepository.findTenantId(request.getTenantCode().strip())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESET_PROOF_INVALID));
        return accounts.inCompany(tenant, () -> {
            String proof = request.getResetProof();
            Long owner = passwordResetStoreService.findOwner(tenant, proof);
            if (owner == null) {
                throw new BusinessException(ErrorCode.RESET_PROOF_INVALID);
            }
            User user = userRepository.findAccountForUpdate(tenant, owner)
                    .filter(account -> !account.isDemoUser() && account.getUserPw() != null)
                    .orElseThrow(() -> new BusinessException(ErrorCode.RESET_PROOF_INVALID));
            if (passwordEncoder.matches(request.getNewPassword(), user.getUserPw())) {
                throw new BusinessException(ErrorCode.PASSWORD_POLICY_VIOLATION, "이전과 다른 비밀번호를 입력해주세요.");
            }
            String encoded = passwordEncoder.encode(request.getNewPassword());
            if (!passwordResetStoreService.consume(tenant, owner, user.getRecoveryGeneration(), proof)) {
                throw new BusinessException(ErrorCode.RESET_PROOF_INVALID);
            }
            user.updatePassword(encoded);
            return PasswordResetConfirmResponseDto.success();
        });
    }

    private String generateVerificationCode() {
        int code = 100000 + verificationCodeRandom.nextInt(900000);
        return String.valueOf(code);
    }

    private void validatePasswordPolicy(String password) {
        com.minierp.backend.global.security.PasswordPolicy.validate(password);
    }

    @Transactional
    public LoginResponseDto changePassword(Long userId, String currentPassword, String newPassword) {
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        if (user.getUserPw() == null || !passwordEncoder.matches(currentPassword, user.getUserPw())) {
            throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
        }
        validatePasswordPolicy(newPassword);
        if (passwordEncoder.matches(newPassword, user.getUserPw())) {
            throw new BusinessException(ErrorCode.PASSWORD_POLICY_VIOLATION);
        }
        user.updatePassword(passwordEncoder.encode(newPassword));
        userRepository.flush();
        return LoginResponseDto.of(jwtTokenProvider.generateAccessToken(user.getTenantId(), userId.toString(), user.getTokenVersion()),
                jwtTokenProvider.getAccessTokenExpirationSeconds(), UserResponseDto.from(user),
                user.isMustChangePassword());
    }
}
