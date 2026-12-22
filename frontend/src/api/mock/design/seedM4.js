// 디자인 시나리오의 프로젝트·업무 (시안 ⑦-6 ~ ⑦-6c): 그룹웨어 고도화(WF) 18개 업무 + 다른 프로젝트
export function seedDesignProjects({ db, project, task, st }) {
  const id = db.byName;
  const m = (...names) => names.map((n) => id[n]);
  const wf = project(
    'WF',
    '그룹웨어 고도화',
    id['박준서'],
    m('강태오', '최희운', '정민우', '윤서아', '한도겸'),
    -63,
    53,
    'HIGH',
    '전자결재·근태·휴가·캘린더를 하나의 그룹웨어에서 쓰도록 고도화합니다.',
  );
  const t = (no, title, status, who, prio, due, content = '') => {
    const x = task(wf, no, title, status, id[who[0]], prio, due, content || `${title} 작업입니다.`);
    x.assigneeIds = who.map((n) => id[n]);
    return x;
  };
  // 완료 10 (마지막 값: 완료한 날 — 오늘(12/7) 기준 며칠 전)
  [
    [1, '요구사항 정리', '박준서', -55],
    [2, '화면 설계', '송유나', -50],
    [3, 'DB 설계', '정민우', -45],
    [4, '로그인 API', '최희운', -40],
    [5, '조직도 API', '정민우', -35],
    [6, '결재 양식 CRUD', '최희운', -30],
    [8, '결재선 미리보기', '정민우', -5],
    [10, '홈 브리핑 문구 수정', '강태오', -3],
    [13, '근태 판정 규칙 정리', '정민우', -14],
  ].forEach(([no, title, who, off]) => t(no, title, 'DONE', [who], 'MEDIUM', off));
  t(7, '휴가 신청에 반차 선택 추가', 'DONE', ['윤서아', '강태오'], 'MEDIUM', -9);
  // 진행 중 4
  t(11, '로그인 5회 실패 시 잠금 정책 적용', 'DOING', ['정민우'], 'HIGH', -3);
  t(12, '결재 알림 메일 문구 정리', 'DOING', ['강태오'], 'MEDIUM', 2);
  t(9, '알림 읽음 처리 개선', 'DOING', ['강태오', '최희운'], 'MEDIUM', 5);
  t(16, '근태표 엑셀 받기 오류 수정 (병합 셀 깨짐)', 'DOING', ['강태오'], 'MEDIUM', 7);
  // 할 일 4
  t(14, '휴가 캘린더 색상 구분', 'TODO', ['강태오'], 'MEDIUM', 2);
  t(17, '필독 공지 읽음 현황 조회 API 설계', 'TODO', ['최희운', '강태오'], 'HIGH', 11);
  t(18, '모바일 출근 버튼 위치 조정', 'TODO', ['윤서아'], 'MEDIUM', 14);
  t(19, '근태 마감 전 미처리 정정 알림', 'TODO', ['한도겸'], 'MEDIUM', 16);
  wf.status = 'PROGRESS';
  wf.updatedAt = '2026-12-06T18:00:00'; // 왼쪽 메뉴 '내가 속한 프로젝트'에서 맨 위

  const msg = project(
    'MSG',
    '사내 메신저 검토',
    id['박준서'],
    m('강태오', '최희운'),
    -20,
    40,
    'MEDIUM',
    '사내 메신저 도입을 검토합니다.',
  );
  task(msg, 1, '메신저 후보 비교', 'DOING', id['최희운'], 'MEDIUM', 10, '후보 서비스 비교표를 만듭니다.');
  msg.status = 'PROGRESS';
  const sec = project(
    'SEC',
    '2026 하반기 보안 점검',
    id['박준서'],
    m('강태오', '정민우'),
    -30,
    25,
    'HIGH',
    '하반기 보안 점검을 진행합니다.',
  );
  task(sec, 1, 'PC 보안 업데이트 확인', 'TODO', id['정민우'], 'HIGH', 12, '전 직원 PC 업데이트를 확인합니다.');
  sec.status = 'PROGRESS';
  ['2025 상반기 보안 점검', '사내 위키 도입', '근태 앱 시범 운영', '전자결재 1차 오픈'].forEach((title, i) => {
    const p = project(
      `E${i + 1}`,
      title,
      id['박준서'],
      m('강태오'),
      -300 + i * 20,
      -120 + i * 20,
      'LOW',
      `${title} 프로젝트입니다.`,
    );
    p.status = 'DONE';
  });
  void st;
}
