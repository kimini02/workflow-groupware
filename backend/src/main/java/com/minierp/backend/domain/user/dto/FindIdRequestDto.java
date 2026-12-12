package com.minierp.backend.domain.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;

@Getter
public class FindIdRequestDto {
    @NotBlank(message = "회사 코드는 필수입니다.")
    private String tenantCode;
    @NotBlank(message = "이름은 필수입니다.")
    private String name;
    @NotBlank(message = "이메일은 필수입니다.")
    private String email;
    public void setEmail(String email) {
        this.email = email == null ? null : email.strip();
    }
}
