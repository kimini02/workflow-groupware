package com.minierp.backend.domain.user.service;

import com.minierp.backend.domain.user.repository.UserRepository;
import com.minierp.backend.global.service.*;
import com.minierp.backend.global.security.PasswordPolicy;
import com.minierp.backend.global.exception.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.*;
import org.springframework.web.util.UriComponentsBuilder;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class InvitationService {
    private final InvitationTokenStore tokens;
    private final AccountTransactions accounts;
    private record Delivery(String token, String loginId) {}
    private final MailService mail;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    @Value("${app.mail.enabled:false}")
    private boolean enabled;
    @Value("${app.invitation.setup-url:http://localhost:5173/password/setup}")
    private String setupUrl;
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    public void send(EmployeeService.InvitationRequested event) {
        if (!enabled) {
            return;
        }
        try {
            // 커밋 순서와 콜백 실행 순서가 다를 수 있으므로 잠금 안에서 발급 세대를 다시 대조한다.
            Delivery delivery = accounts.inCompany(event.tenant(), () -> {
                var user = users.findAccountForUpdate(event.tenant(), event.userId()).orElse(null);
                if (user == null || user.getUserPw() != null || !user.getUserEmail().equals(event.email())
                        || user.getRecoveryGeneration() != event.generation()) {
                    return null;
                }
                String token = UUID.randomUUID().toString();
                tokens.save(event.tenant(), token, event.userId(), event.email(), event.generation());
                return new Delivery(token, user.getLoginId());
            });
            if (delivery == null) {
                return;
            }
            // 발급 직후 다른 요청이 커밋한 주소 변경·재발송도 반영한다.
            boolean current = accounts.inCompany(event.tenant(), () ->
                    users.existsByTenantIdAndIdAndRecoveryGenerationAndUserPwIsNull(
                            event.tenant(), event.userId(), event.generation()));
            if (!current || !Long.valueOf(event.userId()).equals(tokens.owner(event.tenant(), delivery.token()))) {
                return;
            }
            String link = UriComponentsBuilder.fromUriString(setupUrl)
                    .queryParam("setupToken", delivery.token())
                    .build()
                    .encode()
                    .toUriString();
            mail.sendInvitationMail(event.email(), delivery.loginId(), link);
            event.result().invitationDelivered();
        } catch (RuntimeException ex) {
            // Do not log the exception: SMTP/Redis exceptions can include message bodies or tokens.
            log.warn("초대 메일 발송 실패: 사원 등록은 유지됩니다. 재발송을 이용하세요.");
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void revokeChangedEmail(EmployeeService.InvitationEmailChanged event) {
        tokens.revokeForEmail(event.tenant(), event.userId(), event.oldEmail(), event.generation());
    }

    public void setup(String tenantCode, String token, String password) {
        PasswordPolicy.validate(password);
        long tenant = users.findTenantId(tenantCode.strip())
                .orElseThrow(() -> new BusinessException(ErrorCode.SETUP_TOKEN_INVALID));
        accounts.inCompany(tenant, () -> {
            Long userId = tokens.owner(tenant, token);
            if (userId == null) {
                throw new BusinessException(ErrorCode.SETUP_TOKEN_INVALID);
            }
            var user = users.findAccountForUpdate(tenant, userId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.SETUP_TOKEN_INVALID));
            if (user.getUserPw() != null || !userId.equals(tokens.consume(
                    tenant, token, user.getUserEmail(), user.getRecoveryGeneration()))) {
                throw new BusinessException(ErrorCode.SETUP_TOKEN_INVALID);
            }
            user.updatePassword(encoder.encode(password));
            return null;
        });
    }
}
