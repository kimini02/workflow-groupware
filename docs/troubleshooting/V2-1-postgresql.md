# V2-1 · MariaDB에서 PostgreSQL 16으로 전환

기준은 PR #24가 합쳐진 develop `3e47b8b`이며 V9의 AI 피드백 두 컬럼을 포함한다. 운영 데이터 이관은 범위 밖이다.

## 이관과 운영 경계

- MariaDB 원문 V1~V9는 `db/mariadb-history`에 보존한다. Flyway의 앱 기본 경로인 `db/migration`에는 빈 PostgreSQL용 V9 기준선과 대소문자 정책 V10을 둔다. 서로 다른 DB의 이관 이력을 한 위치에서 해석하는 일을 피하고, 역사적 이관 테스트는 명시적으로 보존 경로를 사용한다.
- 격리한 MariaDB 10.11.19에 V1~V9를 적용한 뒤 스키마와 Flyway 시드만 추출했다. PostgreSQL 기준선은 33개 테이블, 47개 외래 키, 참조 인덱스, 삭제 규칙, 컬럼 길이와 생성 표지를 보존한다. `datetime(6)`은 시간대 없는 `timestamp(6)`, 플래그는 `boolean`, 자동 번호는 identity로 옮겼다. 명시 ID 시드가 있는 테이블만 `setval`로 맞춘다.
- `FOR UPDATE OF a`는 근태 조회에서 NULL이 될 수 있는 외부 조인 쪽을 제외하고, 갱신 대상 근태 행을 잠근다. 업서트는 실제 중복 키에 `ON CONFLICT`를 건다. 프로젝트 멤버와 업무 마감 알림은 각각 업무 복합 키의 중복만 무시한다. MariaDB `INSERT IGNORE`가 그 밖의 데이터 오류까지 경고로 낮출 수 있었던 점은 두 DB의 차이다.
- 앱 연결은 `lock_timeout = '50s'`를 설정한다. `40P01`, `55P03`, `40001`은 기존 `LOCK_CONFLICT` 409 문구로 안내한다. 그 외 SQLSTATE에는 기존 오류 처리를 적용한다. Nginx의 30초 제한이 먼저 만료될 수 있어 프록시를 통하는 모든 요청에서 409를 보장할 수 없다.
- 운영 DB 생성·권한 설정·배포는 V2-3에 남긴다. 로컬·CI와 같은 PostgreSQL 16/UTF-8, ICU 지원과 동일한 ICU 정렬 규칙 버전을 확인한다. `pg_collation.collversion`과 `pg_collation_actual_version(oid)`를 대조하고 혼합 한글·영문 순서 픽스처를 운영 준비 검증에 사용한다.

## 대소문자 재현과 선택

격리된 PostgreSQL 16.16에서 `Kim@x.com`, 소문자, 전각, 악센트, 끝 공백 변형을 같은 유일 키로 넣었다. MariaDB `utf8mb4_unicode_ci`는 1행, PostgreSQL 기본 유일 키는 5행을 남겼다. PostgreSQL 전환 직후 업무 경로의 직원 등록 HTTP 테스트에서 두 번째 등록 응답에 `EMAIL_ALREADY_EXISTS`가 없어 실패하는 것도 재현했다.

| 후보 | 남은 행 | 대소문자가 다른 파라미터의 계획 | LIKE와 변경 범위 |
|---|---:|---|---|
| citext | 4 | 실제 `setString` 기본 varchar는 0행 / Seq Scan. `CAST(? AS citext)` 또는 `stringtype=unspecified`는 1행 / Index Only Scan | 이 실험에서 대소문자 무시. 캐스트를 조회마다 넣거나 드라이버 전체의 문자열 타입 결정을 바꿔야 한다. 컬럼 길이 보존도 별도로 다뤄야 한다. |
| lower() 유일 인덱스 | 4 | `lower(열)=lower(?)`는 Index Scan | 컬럼 타입과 전역 드라이버 설정을 유지. JDBC·JPA에서 동등 비교를 명시하고 패턴 검색은 ILIKE를 사용한다. |
| ICU 비결정 정렬 | 2 | 기본 가중치 `und-u-ks-level1`의 동등 비교는 Index Only Scan | PostgreSQL 16에서 해당 정렬 규칙으로 LIKE를 실행하면 오류가 나고, 승인 범위보다 넓게 악센트도 무시한다. |
| 별도 정규화 컬럼 | 3 | NFKC + lower 생성 컬럼은 Index Scan | 전각을 합친다. 승인된 정책보다 범위가 넓고 컬럼을 추가해야 한다. |

네 후보의 동등 조회 계획은 각 테이블에 합성 데이터 20,000행을 넣고 `ANALYZE`한 뒤 확인했다. JDBC 파라미터 실험은 실제 PostgreSQL 드라이버의 PreparedStatement로 수행했다. `PostgresCompatibilityTest`는 앱 JdbcTemplate을 사용해 실제 사용자 유일 인덱스의 실행 계획을 검증한다. `M1AcceptanceTest`는 실제 직원 등록, JPA 로그인 및 사원 검색을 거친다.

**선택** · `lower()` 유일 인덱스와 조회. 이메일·로그인 ID·부서/역할/메뉴/양식 코드·프로젝트 키에 적용하며 문자열의 저장 표현은 유지한다. 이메일과 로그인 ID만 입력 경계에서 `strip()`한다. 계정 검색은 대소문자를 무시하며 전각·악센트가 섞인 계정의 입력 제한은 V2-4 사항이다.

## 이름 정렬, NULL, 시각

- 실제 MariaDB·PostgreSQL 비교에서 PostgreSQL 기본, 기본 ICU, 한국어 ICU 이름순이 모두 기존 MariaDB 순서와 달랐다. DB 기본 로캘 지정은 다른 문자열 컬럼까지 바꾸고 설치마다 로캘 이름이 달라질 수 있다. C 정렬은 안정적이지만 코드포인트 순서로 비교한다. 이름순 쿼리에만 같은 한국어 ICU 정렬 규칙을 지정한다. 픽스처의 혼합 순서는 가, 가, 나, 다, Ada, Zoe이고, 같은 이름은 기존 ID 순서를 유지한다.
- 오름차순 NULL 먼저, 내림차순 NULL 나중을 양쪽 DB에서 비교했다. 마감일, 기안/갱신 시각과 입사일처럼 NULL이 가능한 정렬에 `NULLS FIRST/LAST`를 명시한다. 필수 컬럼에는 추가하지 않는다.
- M2-0의 지역 시각 계약을 유지한다. 기본 시간대와 UTC JVM에서 실제 JdbcTemplate/SqlStore를 통해 `2026-04-06T21:07:29.213456`이 오프셋 없이 유지되는지 확인한다.

## 기본 테스트에서 제외한 측정과 CI

- `M4HomeGrowthTest#homeSqlCountStaysFixedAndAnalyzesScopedWorkAtOneTenAndHundredTimes`, `M4QueryGrowthTest#summaryCostWhenUnrelatedTasksGrowTenAndOneHundredTimes`는 MariaDB의 Handler_read 측정이다. V2-2에서 PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)`로 다시 잰다. 기존 MariaDB 측정 문서는 그대로 두었다.
- 기존 opt-in `experiment/` 실행기와 `AssistantEvalGradeRunnerTest`, `AssistantEvalLiveRunnerTest`는 기본 빌드에 넣지 않는다. AI 가짜 모델, 현재 동시 승인·상신·연차·문서번호 테스트와 보존 이관 스크립트의 역사 검증은 기본 테스트에 남긴다.
- CI는 Docker 사전 검사와 별개로 Surefire XML이 없거나 skipped가 1건 이상이면 실패한다. Docker 소켓을 차단한 검증에서 Maven 자체는 6건 skip으로 성공했고, XML 검사 단계는 이를 실패로 처리했다.

## AI 비서 검증 SQL에서 발견한 차이

첫 PR CI에서 전체 533건 중 AI 비서 테스트 20건이 SQL 오류를 냈다. PostgreSQL은 boolean을 그대로 합산할 수 없고, JDBC가 문자열로 바인딩한 값을 bigint ID 비교나 date 삽입에 암묵적으로 변환하지 않았다. MariaDB의 `IFNULL`도 인식하지 않았다. 테스트 전용 정답 쿼리는 `COUNT(*) FILTER`로, 검증 쿼리는 `COALESCE`와 실제 `Long`·`LocalDate` 바인딩으로 옮겼다. 관련 가짜 모델·피드백·도구 권한·정답 계산 테스트 38건을 같은 단언으로 재실행해 모두 통과했다.

## 한계와 차이

전각·악센트·비계정 입력의 후행 공백 동등 처리와 MariaDB 이름 정렬 순서는 이관 호환 기준에서 제외했다. 앞뒤 공백 제거는 이메일과 로그인 ID에만 적용한다. 데이터·API 계약에 필요한 새 회사 칸, RLS, 운영 배포 및 백업 변경은 별도 단계다.
