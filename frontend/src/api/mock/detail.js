/**
 * V2-UI-03 목업: 그림 없는 세부 화면에 필요한 것 중 실제 서버에 없는 API.
 * 요청·응답 모양은 각 api/*.js 의 주석을 봅니다.
 */
export function installDetail({ route, db, fail, need, created, userById, deptById }) {
  const won = (n) => Math.round(n);

  /* ───────── 근무 시간·예상 수당 ───────── */
  // 통상 시급은 목업 고정값(시안 시나리오 10,000원 아님: 사람마다 달라 보이지 않도록 급여 정보는 쓰지 않음)
  const HOURLY = 15000;
  route('GET', '/attendance/pay-estimate', (ctx) => {
    need(ctx, 'MY_ATTENDANCE', 'V');
    const overtime = Number(ctx.params.overtimeHours) || 0;
    const holiday = Number(ctx.params.holidayHours) || 0;
    const night = Number(ctx.params.nightHours) || 0;
    const parts = [
      { key: 'overtime', label: '연장 근무', hours: overtime, rate: 1.5 },
      { key: 'holiday', label: '휴일 근무', hours: holiday, rate: 1.5 },
      { key: 'night', label: '야간 근무', hours: night, rate: 0.5 },
    ].map((p) => ({ ...p, amount: won(p.hours * HOURLY * p.rate) }));
    return {
      month: ctx.params.month,
      hourly: HOURLY,
      parts,
      total: parts.reduce((s, p) => s + p.amount, 0),
      note: '통상 시급 × 가산율로 계산한 예상 금액입니다. 실제 지급액은 급여 정산에서 정해집니다.',
    };
  });

  /* ───────── 회사 정보 ───────── */
  const company = {
    name: db.design?.company?.name || '주식회사 플로우랩',
    ceo: db.design?.company?.ceo || '한지원',
    address: '경기도 성남시 분당구 판교로 256번길 12, 5층',
    logo: null,
  };
  route('GET', '/company/info', (ctx) => {
    need(ctx, 'EMPLOYEE', 'V');
    return { ...company };
  });
  route('PUT', '/company/info', (ctx) => {
    need(ctx, 'EMPLOYEE', 'U');
    const b = ctx.body || {};
    if (!String(b.name || '').trim()) fail(400, 'INVALID_INPUT_VALUE', '회사 이름을 입력해 주세요.');
    if (!String(b.ceo || '').trim()) fail(400, 'INVALID_INPUT_VALUE', '대표자 이름을 입력해 주세요.');
    Object.assign(company, {
      name: String(b.name).trim(),
      ceo: String(b.ceo).trim(),
      address: String(b.address || '').trim(),
      logo: b.logo || null,
    });
    return { ...company };
  });

  /* ───────── 월 마감 ───────── */
  const closed = { '2026-10': '2026-11-05T10:20:00', '2026-09': '2026-10-06T09:40:00' };
  const resolved = new Set(); // 목업 연습용: `월:사용자id` 로 남은 건을 처리한 사람
  const closeRows = (month) =>
    db.users
      .filter((u) => u.status === 'ACTIVE')
      .slice(0, 14)
      .map((u, i) => {
        // 마감 안 된 달에는 몇 사람에게 미처리 건이 남아 있는 것처럼 보이게 한다(고정 규칙, 무작위 아님).
        const open = !closed[month] && !resolved.has(`${month}:${u.id}`);
        const pendingFix = open && i % 5 === 2 ? 1 : 0;
        const pendingOvertime = open && i % 7 === 3 ? 2 : 0;
        return {
          userId: u.id,
          name: u.name,
          dept: deptById(u.departmentId)?.name || '',
          pendingFix,
          pendingOvertime,
          status: pendingFix || pendingOvertime ? 'CHECK' : 'OK',
        };
      });
  route('GET', '/attendance/close', (ctx) => {
    need(ctx, 'EMPLOYEE', 'V');
    const month = ctx.params.month || '2026-11';
    const rows = closeRows(month);
    const fixLeft = rows.reduce((n, r) => n + r.pendingFix, 0);
    const otLeft = rows.reduce((n, r) => n + r.pendingOvertime, 0);
    const done = Boolean(closed[month]);
    return {
      month,
      status: done ? 'CLOSED' : 'OPEN',
      closedAt: closed[month] || null,
      closeDay: 5,
      steps: [
        { key: 'fix', label: '출퇴근 정정 처리', count: fixLeft, done: done || fixLeft === 0 },
        { key: 'overtime', label: '연장근무 인정 확인', count: otLeft, done: done || otLeft === 0 },
        { key: 'close', label: '마감', count: 0, done },
      ],
      rows,
    };
  });
  route('POST', '/attendance/close', (ctx) => {
    need(ctx, 'EMPLOYEE', 'U');
    const month = ctx.body?.month;
    if (!month) fail(400, 'INVALID_INPUT_VALUE', '마감할 달을 골라 주세요.');
    if (closed[month]) fail(409, 'ALREADY_CLOSED', '이미 마감한 달입니다.');
    if (closeRows(month).some((r) => r.status !== 'OK'))
      fail(409, 'CLOSE_BLOCKED', '처리하지 않은 건이 남아 있어 마감할 수 없습니다.');
    closed[month] = new Date().toISOString().slice(0, 19);
    return { month, status: 'CLOSED', closedAt: closed[month] };
  });
  // 한 사람의 남은 건(정정·연장 인정)을 처리한 것으로 표시
  route('POST', '/attendance/close/resolve', (ctx) => {
    need(ctx, 'EMPLOYEE', 'U');
    const { month, userId } = ctx.body || {};
    if (!month || !userId) fail(400, 'INVALID_INPUT_VALUE', '처리할 사람을 골라 주세요.');
    resolved.add(`${month}:${userId}`);
    return { month, userId };
  });

  /* ───────── AI 사용량 ───────── */
  const AI_RUNS = [
    ['12-07T08:52', '정민우', '오늘 우리 팀에서 휴가 간 사람 알려줘', 'OK', 1.4],
    ['12-07T08:31', '강태오', '내 남은 연차가 며칠이야?', 'OK', 0.9],
    ['12-06T17:48', '윤서아', '이번 주 마감인 업무 보여줘', 'OK', 1.8],
    ['12-06T15:20', '박준서', '결재 기다리는 문서 요약해 줘', 'OK', 2.6],
    ['12-06T11:05', '최희운', '지난달 야근 시간 합쳐 줘', 'FAIL', 3.9],
    ['12-05T16:40', '김하은', '12월 휴가 신청 현황 알려줘', 'OK', 2.1],
    ['12-05T10:12', '한도겸', '프로젝트 WF 진행률은?', 'OK', 1.2],
    ['12-04T14:33', '이도윤', '3층 회의실 예약 가능한 시간?', 'FAIL', 2.4],
    ['12-04T09:58', '정민우', '내 결재 올린 문서 상태 알려줘', 'OK', 1.5],
    ['12-03T18:02', '강태오', '이번 주 일정 정리해 줘', 'OK', 1.7],
    ['12-03T13:45', '박준서', '팀원 출근 현황', 'OK', 1.1],
    ['12-02T10:30', '윤서아', '내 업무 중 지연된 거 있어?', 'OK', 1.6],
  ];
  route('GET', '/ai/usage', (ctx) => {
    need(ctx, 'EMPLOYEE', 'V');
    const q = (ctx.params.q || '').trim();
    const status = ctx.params.status;
    const rows = AI_RUNS.map(([at, name, question, result, sec], i) => ({
      id: i + 1,
      at: `2026-${at}`,
      name,
      question,
      result,
      seconds: sec,
    }))
      .filter((r) => !q || r.question.includes(q) || r.name.includes(q))
      .filter((r) => !status || r.result === status);
    const all = AI_RUNS;
    return {
      month: '2026-12',
      cards: {
        questions: 318,
        users: 27,
        failRate: Math.round((all.filter((r) => r[3] === 'FAIL').length / all.length) * 1000) / 10,
      },
      rows,
    };
  });

  void created;
  void userById;
}
