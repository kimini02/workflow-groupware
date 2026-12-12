# V2-4 ① 회사별 유일성과 참조 무결성

**배포 금지.** V2-5에서 RLS를 적용하고 검증할 때까지 develop의 업무 조회는 다른 회사 데이터도 읽을 수 있다. 이 단계의 앱·시연·배치는 기본 회사 하나로만 실행한다. 회사가 둘인 데이터베이스는 격리된 스키마 테스트에서만 사용한다.

## 이관과 임시 기본값

[V11](../../backend/src/main/resources/db/migration/V11__tenant_schema.sql)은 새 identity의 첫 행으로 기본 회사(ID 1, 코드 `DEFAULT`, 이름 기본 회사, 상태 `ACTIVE`)를 만든다. 회사 소유 30개 테이블에 `tenant_id bigint NOT NULL DEFAULT 1`과 tenants 참조를 함께 추가한다. PostgreSQL은 이 상수 기본값을 기존 행에도 적용한다. V9·V10 시드와 기존 업무 데이터의 ID 및 연결은 유지된다.

기본값 1은 요청에 현재 회사가 없는 ①에서 JDBC와 JPA 쓰기를 계속하기 위한 임시 조치다. ②에서 환경 변수 기반 첫 회사 설정과 요청별 INSERT 방식을 적용할 때 30개 기본값을 함께 교체해야 한다. 회사가 결정되지 않은 쓰기가 조용히 기본 회사로 들어가면 안 된다.

메뉴와 법정 공휴일은 공통이다. 시연은 기존 기본 회사에서 계속 동작하며 demo_sessions와 이를 가리키는 세 참조를 유지한다. 체험 회사 전환은 RLS 도입 이후다.

## 어떤 제약이 바뀌었나

- 회사 코드 자체는 전역에서 대소문자를 무시한다. 로그인 아이디·이메일·부서 코드·역할 코드·양식 코드·프로젝트 키는 `(tenant_id, lower(값))`이 유일하다. 직급 이름·문서번호·최상위 부서·기본 근무 정책도 회사별로 유일하다.
- 문서번호는 회사·접두사·연도, 로그인 번호는 회사·입사 연도가 기본 키다. 두 INSERT의 충돌 대상과 로그인 번호 JPA 식별자도 일치시켰다. 기존 잠금 조회와 UPDATE는 회사 조건이 없어 두 회사의 같은 번호 키를 안전하게 처리하려면 후속 회사 문맥과 RLS가 필요하다.
- 부모 id가 전역 유일한 근태·신청·결재 순서 등의 종속 유일 키는 유지했다. 연차 자동 부여 키는 M·A·Y 모두 전역 사용자 id를 포함하고 시연 키도 세션·사용자 id를 포함한다. [부여 규칙](../../backend/src/main/java/com/minierp/backend/domain/leave/service/LeaveGrantRules.java) · [시연 데이터](../../backend/src/main/java/com/minierp/backend/domain/demo/service/DemoSpaceFactory.java)
- 기존 외래 키 47개 중 43개가 부모의 `(tenant_id, id)`를 참조한다. 메뉴 1개와 시연 세션 3개는 단일 참조다. 기존 삭제 규칙을 보존했다. 각 테이블의 회사 참조 30개까지 총 77개다.
- 전역 일련번호인 기본 키가 URL에 노출되므로 ID 간격으로 다른 회사 활동량을 추정할 여지가 있다. 회사별 업무 번호 도입 후에도 이 한계가 남는다.

## 실행계획에서 발견한 차이

기존 계정 조회는 회사 없이 `lower(login_id)` 또는 `lower(user_email)`만 검색한다. ①에서는 이 경로의 Index Scan을 보존하기 위해 비유일 보조 인덱스 두 개를 둔다. 저장 공간과 쓰기 비용이 추가된다. 로그인·복구 전환 뒤 두 인덱스 제거 여부를 실제 계획으로 재검토한다.

첫 실행에서 단일 회사 사용자 2만 명에 회사 조건을 준 쿼리도 PostgreSQL 16.16이 `idx_users_login_lookup`을 선택했다. 새로 추가했던 복합 인덱스 이름 고정 단언이 실패했다. 단일 회사에서는 회사 조건이 후보를 줄이지 않는다. 기존 JDBC 실행계획 검사는 회사 조건이 없는 두 조회의 Index Scan을 계속 확인한다. 복합 키는 별도 스키마 시험에서 선두 열과 대소문자 중복 거절을 확인한다. [실행계획 테스트](../../backend/src/test/java/com/minierp/backend/integration/PostgresCompatibilityTest.java)

## 재현

Java 17과 Docker에서 backend 디렉터리 기준으로 실행한다.

```sh
./mvnw -B -ntp -Dtest=TenantSchemaTest,PostgresMigrationTest,PostgresCompatibilityTest test
```

[회사 스키마 시험](../../backend/src/test/java/com/minierp/backend/integration/TenantSchemaTest.java)은 V10에 사용자·역할 연결·두 일련번호를 먼저 넣고 V11로 올린다. 기존 FK의 자식·부모·열·삭제 규칙을 이관 뒤와 대조한다. 두 회사에서 동일 값이 저장되는지, 같은 회사 중복은 23505, 타사 행 연결은 23503과 예상 제약 이름으로 거절되는지 확인한다. 빈 DB에 대한 Flyway 반복 실행과 Hibernate validate도 검증한다. 로컬 PostgreSQL 16.16에서 세 클래스 16건이 모두 통과했다.
