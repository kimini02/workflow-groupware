# V2-4 ② 현재 회사와 로그인

**V2-5 RLS 검증 전까지 배포 금지.** 업무 조회와 번호 행 잠금·갱신은 회사 조건을 추가하지 않았다. 전역 id가 URL에 보이면 타사 활동량을 추정할 수 있다. 회사가 두 곳인 시험은 로그인과 스키마 확인에만 쓴다. V2-5에서 두 회사가 같은 접두사와 연도로 동시에 번호를 발급하는 경우를 확인해야 한다.

## 로그인에서 요청까지

로그인은 회사 코드(tenantCode)·아이디(id)·비밀번호(password)를 받는다. 코드와 아이디의 양끝 공백을 제거하고 DB에서 lower로 비교한다. 회사 코드로 회사를 찾고 그 회사 안에서 계정을 조회한다. 회사 없음·계정 없음·비밀번호 불일치 모두 HTTP 401과 INVALID_CREDENTIALS를 반환한다. 계정을 찾지 못해도 같은 인코더로 시작 때 만들어 둔 임의 해시와 한 번 비교한다. DB 조회와 런타임 편차까지 없애는 보장은 없다.

토큰 형식은 유지한다. 인증 필터가 토큰의 전역 사용자 id로 읽은 DB 행에서 회사 번호를 얻고 인증 성공 뒤 요청 범위에만 보관한다. 클라이언트의 회사 헤더는 사용하지 않는다. 요청 종료와 예외 모두 try-with-resources로 정리한다.

## 회사 칸을 채우는 두 방법

| 경로 | INSERT마다 명시 | 선택한 트랜잭션 설정 방식 |
|---|---|---|
| JDBC·JPA·연결 테이블 | 모든 INSERT와 컬렉션 매핑에 회사 값 전달 | JpaTransactionManager가 트랜잭션을 시작한 뒤 같은 연결에서 set_config의 세 번째 인자를 true로 지정 |
| 근태 마감·연차 부여·업무 기한·시연 정리 | 각 작업과 이력 저장까지 인자로 전달 | 네 스케줄러 진입부에 INITIAL_TENANT 명시. 이력용 새 트랜잭션도 다시 설정. 회사 순회는 ④ |
| 시연 생성 | 생성되는 모든 행에 값 전달 | 기본 회사 범위 안에서 TransactionTemplate 실행 |
| 초대 수락 | 기존 계정의 비밀번호 UPDATE라 대상 INSERT 없음 | 신규 행 없음. 초대 토큰과 회사의 결합은 ③ |
| 첫 회사와 관리자 | 사용자와 역할 연결에 값 전달 | V11 기본 행과 시드 유지. 최초 관리자 트랜잭션에서 회사 1을 직접 지정하고 JPA로 저장 |
| 트랜잭션 밖 | 명시 전달 가능 | 설정이 없으므로 단순 조회에 회사 문맥이 전달되지 않음. 회사가 필요한 INSERT는 거절 |

명시 전달은 SQL에서 회사가 보이는 장점이 있다. 이번에는 JDBC와 JPA의 연관 테이블까지 같은 기준을 적용하고 V2-5가 같은 설정을 읽도록 트랜잭션 방식을 택했다. 대신 회사가 있는 트랜잭션마다 설정 쿼리 1회가 든다. 다른 트랜잭션 관리자나 비동기 스레드로 자동 전파되지 않는다.

V12는 30개 고정 기본값을 모두 교체한다. 설정이 없거나 풀에 빈 문자열이 남으면 NULLIF와 NOT NULL로 쓰기를 거절한다. 회사가 없는 직접 SQL도 같은 규칙을 따른다. 단, tenant_id를 직접 지정하는 SQL과 업무 조회의 격리는 아직 보장되지 않는다.

최초 관리자 환경 변수와 함께 INITIAL_TENANT_CODE, INITIAL_TENANT_NAME을 지정한다. 생략 시 V11의 DEFAULT와 기본 회사를 유지한다. 최초 관리자가 이미 있으면 값을 덮어쓰지 않는다. 기본 회사 초기화 시 앱 Clock으로 생성 시각을 넣는다. 기존 V11의 LOCALTIMESTAMP 기본값은 V12에서 제거한다.

## 시험 중 관찰

- 회사 없이 작업 기한 서비스를 직접 실행한 M5 테스트에서 batch_runs.tenant_id가 거절됐다. 테스트 호출부에도 스케줄러와 같은 회사를 명시했다. 별도로 회사 없는 INSERT 거부를 확인한다.
- 두 회사에 같은 이메일을 넣자 회사 조건이 없는 복구 조회가 Bitmap Index Scan을 선택했다. ③까지 기존 단일 회사 2만 건의 이메일 검사와 보조 인덱스를 유지한다. 로그인은 두 회사 각 2만 건에서 uk_users_login_id Index Scan을 확인하고 idx_users_login_lookup을 제거했다.
- 테스트 인스턴스를 클래스 단위로 만들자 컨테이너 시작 전 포트 조회가 실패했다. 컨테이너 시작 뒤 정적 BeforeAll에서 데이터를 넣는다. 앱 풀 하나를 이관에도 공유했을 때 Flyway 이력 테이블 생성 중 연결 획득이 30초 후 실패했다. 같은 테스트 DB에 이관 연결을 분리해 앱 풀은 한 개로 유지했다.
- 기존 단일 회사 통합 테스트의 직접 SQL 픽스처는 PostgresIntegrationTest에 회사 1을 명시한다. TenantContextTest는 그 설정을 제거한 연결로 두 회사 로그인과 동일 PID 재사용, 트랜잭션 밖 조회, 커밋·롤백 뒤 설정, 문맥 없는 INSERT, JPA 사용자와 역할 연결을 확인한다. M5의 prod 프로필도 픽스처 기본값 없이 실행한다.
- 세 가지 로그인 실패는 예열 후 순서를 바꿔 각각 5회 측정한다. 시간 자체는 기록용이다. 자동 검증은 동일 오류와 요청당 matches 호출 1회다.

## 재실행

backend에서 Java 17과 Docker로 실행한다.

```sh
./mvnw -B -ntp -Dtest=TenantContextTest,PostgresCompatibilityTest,InitialAdminPostgresTest,M5ProductionTest test
./mvnw -B -ntp test
./mvnw -B -Duser.timezone=UTC test
python3 ../.github/scripts/check-surefire.py target/surefire-reports
```
