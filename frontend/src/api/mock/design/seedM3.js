// 디자인 시나리오의 근태 처음 데이터 (시안 ⑦-3b, 홈): 강태오의 12/1~12/4 기록과 출퇴근 정정 문서
export function seedDesignAttendance({ db, m2state, newRecord, getRec, judge }) {
  const id = db.byName;
  // 정정 양식도 팀장 → 인사팀 결재선
  const fix = m2state.forms.find((f) => f.code === 'ATTENDANCE_FIX');
  fix.name = '출퇴근 정정';
  fix.steps = [
    { lineKind: 'APPROVER', approverType: 'DEPT_HEAD' },
    { lineKind: 'APPROVER', approverType: 'ROLE', roleCode: 'CUSTOM_4' },
  ];
  const taeo = db.users.find((u) => u.id === id['강태오']);
  const put = (date, clockIn, clockOut) => {
    const rec = getRec(taeo.id, date) || newRecord(taeo, date, {});
    rec.clockInAt = `${date}T${clockIn}:00`;
    rec.clockOutAt = clockOut ? `${date}T${clockOut}:00` : null;
    rec.absent = false;
    rec.outResult = null;
    judge(rec);
    if (!clockOut) rec.outResult = 'MISSING';
    return rec;
  };
  put('2026-12-01', '09:59', '19:05');
  put('2026-12-02', '09:48', '18:30');
  put('2026-12-03', '09:55', null);
  put('2026-12-04', '10:14', null);

  const at = (md, hm) => `2026-${md.slice(0, 2)}-${md.slice(2)}T${hm}:00`;
  m2state.run(
    taeo.id,
    'ATTENDANCE_FIX',
    '출퇴근 정정 · 12/03 퇴근 기록 누락',
    { workDate: '2026-12-03', clockOut: '18:40', reason: '퇴근 기록 누락' },
    at('1204', '09:50'),
    [
      ['approve', id['박준서'], at('1204', '10:30')],
      ['approve', id['김하은'], at('1204', '13:00')],
    ],
  );
}
