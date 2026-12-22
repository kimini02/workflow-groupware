// 디자인 시나리오의 결재·연차 처음 데이터 (시안 ⑦-2b~2f, ⑦-3b, 홈). 오늘은 2026-12-07(월) 09:00.
export function seedDesignApprovals({ db, state, run, fail, person }) {
  state.run = run;
  const id = db.byName;

  // 양식 이름은 시안 왼쪽 메뉴·문서 화면과 같게
  const names = {
    LEAVE: '연차·반차 신청',
    OVERTIME: '연장 근무 신청',
    GENERAL: '일반 품의',
    ATTENDANCE_FIX: '출퇴근 정정',
  };
  Object.entries(names).forEach(([code, name]) => {
    const f = state.forms.find((x) => x.code === code);
    if (f) f.name = name;
  });

  // 양식의 결재선을 시안과 같게: 휴가·연장은 팀장 → 인사팀, 품의는 팀장 → 경영지원팀(재무 승인)
  const setSteps = (code, steps) => {
    state.forms.find((f) => f.code === code).steps = steps;
  };
  const head = { lineKind: 'APPROVER', approverType: 'DEPT_HEAD' };
  setSteps('LEAVE', [head, { lineKind: 'APPROVER', approverType: 'ROLE', roleCode: 'CUSTOM_4' }]);
  setSteps('OVERTIME', [head, { lineKind: 'APPROVER', approverType: 'ROLE', roleCode: 'CUSTOM_4' }]);
  setSteps('GENERAL', [head, { lineKind: 'APPROVER', approverType: 'ROLE', roleCode: 'CUSTOM_6' }]);
  // 재무 승인 역할은 경영지원팀 서민재가 맡습니다.
  db.users.find((u) => u.id === id['서민재']).roles.push('CUSTOM_6');

  const at = (md, hm = '10:12') => `2026-${md.slice(0, 2)}-${md.slice(2)}T${hm}:00`;
  const taeo = id['강태오'];
  const junseo = id['박준서'];
  const haeun = id['김하은'];
  const heeun = id['최희운'];

  // 강태오: 지난 연차 5일(10/12~10/16), 다음 주 연차 12/10~12/11(승인), 이번 연차 12/17~12/18(박준서 확인 중)
  run(
    taeo,
    'LEAVE',
    '연차 · 10/12–10/16',
    { leaveType: 'ANNUAL', startDate: '2026-10-12', endDate: '2026-10-16', handoverUserId: heeun, reason: '가족 여행' },
    at('1001', '09:20'),
    [
      ['approve', junseo, at('1001', '11:00')],
      ['approve', haeun, at('1001', '14:00')],
    ],
  );
  run(
    taeo,
    'LEAVE',
    '연차 · 12/10–12/11',
    { leaveType: 'ANNUAL', startDate: '2026-12-10', endDate: '2026-12-11', handoverUserId: heeun, reason: '개인 사유' },
    at('1120', '09:40'),
    [
      ['approve', junseo, at('1120', '11:30')],
      ['approve', haeun, at('1121', '10:00')],
    ],
  );
  // 윤서아: 12/9 오전 반차 (승인) — 홈 '이번 주 우리 팀'에 나오는 반차. 시안 홈은 이 사람을 '최서윤'으로 적었지만 조직도에 맞춰 윤서아로 둡니다.
  run(
    id['윤서아'],
    'LEAVE',
    '반차 · 12/09 오전',
    { leaveType: 'HALF_AM', startDate: '2026-12-09', endDate: '2026-12-09', reason: '병원 진료' },
    at('1125', '09:10'),
    [
      ['approve', junseo, at('1126', '10:40')],
      ['approve', haeun, at('1126', '14:20')],
    ],
  );
  // 최희운: 12/9 오전 반차 (승인)
  run(
    heeun,
    'LEAVE',
    '반차 · 12/09 오전',
    { leaveType: 'HALF_AM', startDate: '2026-12-09', endDate: '2026-12-09', reason: '병원 진료' },
    at('1203', '09:30'),
    [
      ['approve', junseo, at('1205', '09:20')],
      ['approve', haeun, at('1205', '11:00')],
    ],
  );

  // 강태오: 연장 근무 11/27 (반려). 출퇴근 정정 12/03 은 근태 처리기가 들어온 뒤 seedM3 에서 만듭니다.
  run(
    taeo,
    'OVERTIME',
    '연장 근무 · 11/27 배포 대응',
    { overtimeDate: '2026-11-27', startTime: '19:00', endTime: '21:00', reason: '사전 신청 없이 올림' },
    at('1127', '21:30'),
    [['reject', junseo, at('1130', '09:30'), '사전 신청 없이 올렸어요. 다음부터는 미리 신청해 주세요.']],
  );

  // 박준서의 결재함: 오래 기다린 순서
  run(
    taeo,
    'LEAVE',
    '연차 · 12/17–12/18',
    { leaveType: 'ANNUAL', startDate: '2026-12-17', endDate: '2026-12-18', handoverUserId: heeun, reason: '개인 사유' },
    at('1204', '10:12'),
  );
  run(
    id['정민우'],
    'OVERTIME',
    '연장 근무 · 12/04',
    { overtimeDate: '2026-12-04', startTime: '19:00', endTime: '21:00', reason: '배포 대응' },
    at('1205', '19:05'),
  );
  run(
    heeun,
    'GENERAL',
    '모니터 구매 품의 (27인치 2대)',
    {
      content: '1월 입사자 2명 자리용 27인치 모니터 2대. 기존 재고 없음 확인했어요.',
      purpose: '신규 입사자 자리',
      amount: 612000,
    },
    at('1207', '08:40'),
  );
  run(
    id['윤서아'],
    'FIELD_WORK',
    '외근 · 12/15 고객사 정기 점검',
    { workDate: '2026-12-15', startTime: '13:00', endTime: '18:00', place: '판교', reason: '고객사 정기 점검 미팅' },
    at('1207', '08:55'),
  );
  // 외근 12/02 (강태오, 승인) — 신청 내역용
  run(
    taeo,
    'FIELD_WORK',
    '외근 · 판교 고객사 정기 점검 미팅 및 장애 회고',
    { workDate: '2026-12-02', startTime: '13:00', endTime: '18:00', place: '판교', reason: '고객사 정기 점검 미팅' },
    at('1201', '09:00'),
    [['approve', junseo, at('1201', '10:00')]],
  );
  // 박준서 임시 저장 1건
  run(
    junseo,
    'GENERAL',
    '팀 회식비 지원 요청',
    { content: '12월 팀 회식비 지원을 요청합니다.', amount: 300000 },
    at('1206', '16:00'),
    'draft',
  );
  // 참조 문서 (왼쪽 메뉴 '참조 문서 2'): 강태오·박준서가 참조로 받은 다른 팀 문서
  run(
    id['송유나'],
    'GENERAL',
    '디자인 툴 구독 갱신 품의',
    { content: '디자인팀 협업 툴 연간 구독을 갱신합니다.', purpose: '디자인 툴', amount: 1200000 },
    at('1203', '14:00'),
  );
  run(
    id['노하린'],
    'GENERAL',
    '고객 행사 다과 품의',
    { content: '12월 고객 행사용 다과 구매를 요청합니다.', purpose: '고객 행사', amount: 250000 },
    at('1204', '16:00'),
  );
  state.documents.slice(-2).forEach((d) => {
    d.references.push(person(taeo), person(junseo));
  });
  // 강태오 임시 저장 1건 (왼쪽 메뉴 '임시 저장 1')
  run(
    taeo,
    'GENERAL',
    '스터디 도서 구매 품의',
    { content: '팀 스터디용 도서 3권 구매를 요청합니다.', amount: 78000 },
    at('1206', '17:00'),
    'draft',
  );
  void fail;
}

export function registerFieldWork(registerForm, fail) {
  registerForm(
    {
      code: 'FIELD_WORK',
      hidden: true,
      name: '외근·출장 신청',
      shortName: '외근',
      prefix: 'FW',
      ruleName: '외근 기본',
      description: '외근 · 출장',
      options: { dedupeApprover: true, fallbackToUpper: true, skipSelf: true, allowLineEdit: false },
      steps: [{ lineKind: 'APPROVER', approverType: 'DEPT_HEAD' }],
    },
    {
      validateDraft(body) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(body?.workDate || '') || !body.place?.trim() || !body.reason?.trim())
          fail(400, 'INVALID_INPUT_VALUE', '날짜·장소·사유를 입력해 주세요.');
      },
      validate() {},
      onSubmitted() {},
      onApproved() {},
      onClosed() {},
    },
  );
}
