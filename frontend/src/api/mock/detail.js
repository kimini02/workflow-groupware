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

  void db;
  void fail;
  void created;
  void userById;
  void deptById;
}
