package com.minierp.backend.domain.user.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequestDto(
        @NotBlank(message = "회사 코드는 필수입니다.") String tenantCode,
        @NotBlank(message = "아이디는 필수입니다.") String id,
        @NotBlank(message = "비밀번호는 필수입니다.") String password) {
    public LoginRequestDto {
        tenantCode = tenantCode == null ? null : tenantCode.strip();
        id = id == null ? null : id.strip();
    }
}
