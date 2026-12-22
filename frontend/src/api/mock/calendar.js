/**
 * V2-UI-02 목업: 캘린더 일정 (GET·POST /calendar/schedule)
 * 내 휴가(승인·대기), 팀원 휴가, 팀 회의, 회사 일정·공휴일을 한 목록으로 돌려줍니다.
 * 요청·응답 모양은 src/api/calendar.js 의 주석을 봅니다.
 */

const LEAVE_WORD = { ANNUAL: '연차', HALF_AM: '오전 반차', HALF_PM: '오후 반차', SICK: '병가', FAMILY: '경조' };

/** 시안(2026년 12월)에만 있는 고정 일정. userId 는 만든 사람 이름으로 찾습니다. */
function designEvents(userIdOf) {
  const meeting = (date) => ({
    scope: 'TEAM',
    title: '플랫폼개발팀 주간 회의',
    cell: '팀 주간 회의',
    start: date,
    time: '10:00',
    place: '3층 소회의실',
    repeat: '매주 화요일',
  });
  return [
    ...['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-22', '2026-12-29'].map(meeting),
    { scope: 'COMPANY', title: '11월 근태 마감', start: '2026-12-04' },
    { scope: 'ME', title: '고객사 정기 점검 (판교)', start: '2026-12-15', time: '14:00', place: '판교 고객사' },
    { scope: 'COMPANY', title: '연말정산 설명회', start: '2026-12-16', time: '15:00', place: '대강당', unlisted: true },
    { scope: 'TEAM', title: '박준서 연차', start: '2026-12-22', userId: userIdOf('박준서') },
    { scope: 'TEAM', title: '정민우 외근', start: '2026-12-22', userId: userIdOf('정민우') },
    { scope: 'COMPANY', title: '오후 반일 근무', start: '2026-12-24' },
    { scope: 'COMPANY', title: '종무식', start: '2026-12-30', time: '16:00', place: '대강당' },
    { scope: 'COMPANY', title: '12월 근태 마감', start: '2027-01-05' },
  ];
}

export function installCalendar({ route, db, fail, created, userById, m2 }) {
  const { state } = m2;
  const st = { events: [], seq: 1 };
  db.calendar = st;
  if (db.design) {
    const idOf = (name) => db.users.find((u) => u.name === name)?.id;
    st.events = designEvents(idOf).map((e) => ({ id: st.seq++, ...e }));
  }

  // 결재선 첫 사람(직속 결재자) 이름: '승인 · 박준서'
  const approverNameOf = (doc) => doc.lines[0]?.approver?.name || '';

  route('GET', '/calendar/schedule', (ctx) => {
    const from = ctx.params.from;
    const to = ctx.params.to;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '')) {
      fail(400, 'INVALID_INPUT_VALUE', 'from/to 값이 유효하지 않습니다.');
    }
    const me = ctx.user;
    const items = [];

    // 휴가 문서 → 내 일정(승인)·승인 대기·팀원 휴가
    state.documents
      .filter((d) => d.formCode === 'LEAVE' && ['APPROVED', 'IN_PROGRESS'].includes(d.status))
      .filter((d) => d.body.startDate <= to && (d.body.endDate || d.body.startDate) >= from)
      .forEach((d) => {
        const mine = d.drafterId === me.id;
        const drafter = userById(d.drafterId);
        const sameTeam = drafter?.departmentId === me.departmentId;
        if (!mine && !(sameTeam && d.status === 'APPROVED')) return;
        const word = LEAVE_WORD[d.body.leaveType] || '연차';
        const approved = d.status === 'APPROVED';
        items.push({
          id: `d${d.id}`,
          kind: mine ? (approved ? 'me' : 'wait') : 'team',
          title: mine ? `내 ${word}${approved ? '' : ' · 승인 대기'}` : `${drafter.name} ${word}`,
          start: d.body.startDate,
          end: d.body.endDate || d.body.startDate,
          documentId: d.id,
          status: mine ? (approved ? '승인' : '승인 대기') : '',
          approver: mine ? approverNameOf(d) : '',
        });
      });

    // 등록된 일정 (팀 회의·회사 일정·내가 만든 일정)
    st.events
      .filter((e) => e.start >= from && e.start <= to)
      .filter((e) => e.scope !== 'ME' || !e.ownerId || e.ownerId === me.id)
      .forEach((e) => {
        items.push({
          id: `e${e.id}`,
          kind: e.scope === 'ME' ? 'me' : e.scope === 'TEAM' ? 'team' : 'company',
          title: e.cell || e.title,
          fullTitle: e.title,
          start: e.start,
          end: e.start,
          time: e.time || null,
          place: e.place || null,
          repeat: e.repeat || null,
          unlisted: Boolean(e.unlisted),
        });
      });

    // 공휴일
    db.holidays
      .filter((h) => h.date >= from && h.date <= to)
      .forEach((h) => items.push({ id: `h${h.id}`, kind: 'holiday', title: h.name, start: h.date, end: h.date }));

    items.sort((a, b) => a.start.localeCompare(b.start) || (a.time || '99').localeCompare(b.time || '99'));
    const dept = db.departments.find((x) => x.id === me.departmentId);
    return { teamName: dept?.name || null, items };
  });

  route('POST', '/calendar/schedule', (ctx) => {
    const { title, date, time, place, scope } = ctx.body || {};
    if (!String(title || '').trim()) fail(400, 'INVALID_INPUT_VALUE', '일정 이름을 적어 주세요.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) fail(400, 'INVALID_INPUT_VALUE', '날짜를 골라 주세요.');
    const event = {
      id: st.seq++,
      scope: scope === 'TEAM' ? 'TEAM' : 'ME',
      ownerId: ctx.user.id,
      title: String(title).trim(),
      start: date,
      time: time || null,
      place: place || null,
    };
    st.events.push(event);
    return created({ id: `e${event.id}` });
  });
}
