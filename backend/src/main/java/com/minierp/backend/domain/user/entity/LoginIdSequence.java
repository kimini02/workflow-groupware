package com.minierp.backend.domain.user.entity;

import jakarta.persistence.*;
import java.io.Serializable;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "login_id_sequences")
@IdClass(LoginIdSequence.Key.class)
public class LoginIdSequence {
    @Id
    private Long tenantId;
    @Id
    private Integer hireYear;
    @Column(nullable = false)
    private int lastSeq;

    @EqualsAndHashCode
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Key implements Serializable {
        private Long tenantId;
        private Integer hireYear;
    }
}
