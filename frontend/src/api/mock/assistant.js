/**
 * V2-UI-02 목업: AI 비서 (POST /assistant/chat, /assistant/feedback, 업무 쪼개기 되돌리기)
 * 말투·모양만 시안(⑦-7~9)과 같게 흉내 냅니다. 숫자·사람·날짜는 목 데이터에서 읽어 옵니다.
 * 요청·응답 모양은 src/api/assistant.js 의 주석을 봅니다.
 */

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const LEAVE_WORD = { ANNUAL: '연차', HALF_AM: '오전 반차', HALF_PM: '오후 반차', SICK: '병가', FAMILY: '경조' };
const today = () => new Date().toLocaleDateString('sv-SE');
const addDays = (date, n) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dow = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
const md = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
const mdw = (date) => `${md(date)}(${WD[dow(date)]})`;
const DASH = '-';
const hhmm = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function installAssistant({ route, db, fail, userById, deptById, callRoute, m2 }) {
  let requestSeq = 1;
  const reply = (body) => ({ status: 'ANSWER', refuseReason: null, links: [], requestId: requestSeq++, ...body });

  /** 이번 주(월~일) */
  const weekOf = (date) => {
    const monday = addDays(date, -((dow(date) + 6) % 7));
    return [monday, addDays(monday, 6)];
  };

  /* ───────── 질문별 답 ───────── */

  function teamLeave(ctx) {
    const [from, to] = weekOf(today());
    const me = ctx.user;
    const rows = m2.state.documents
      .filter(
        (d) =>
          d.formCode === 'LEAVE' &&
          ['APPROVED'].includes(d.status) &&
          userById(d.drafterId)?.departmentId === me.departmentId &&
          d.body.startDate <= to &&
          (d.body.endDate || d.body.startDate) >= from,
      )
      .sort((a, b) => a.body.startDate.localeCompare(b.body.startDate) || a.id - b.id)
      .map((d) => {
        const end = d.body.endDate || d.body.startDate;
        return {
          name: userById(d.drafterId).name,
          me: d.drafterId === me.id,
          kind: LEAVE_WORD[d.body.leaveType] || '휴가',
          period: end === d.body.startDate ? mdw(d.body.startDate) : `${mdw(d.body.startDate)} ${DASH} ${mdw(end)}`,
        };
      });
    const dept = deptById(me.departmentId)?.name || '우리 팀';
    return reply({
      answer: rows.length
        ? `이번 주(${md(from)}${DASH}${md(to)}) ${dept} 휴가자는 **${rows.length}명**이에요.`
        : `이번 주(${md(from)}${DASH}${md(to)}) ${dept} 휴가자는 없어요.`,
      table: rows.length ? { rows } : null,
      source: '승인된 휴가 기준',
      answeredAt: hhmm(),
      links: [{ label: '캘린더에서 보기', path: '/calendar' }],
    });
  }

  function myLeave(ctx) {
    const year = Number(today().slice(0, 4));
    const bal = callRoute('GET', '/leave/balance', ctx, { year });
    const waiting = m2.state.documents.filter(
      (d) => d.formCode === 'LEAVE' && d.drafterId === ctx.user.id && d.status === 'IN_PROGRESS',
    );
    const days = waiting.reduce((sum, d) => {
      const preview = callRoute('POST', '/leave/days-preview', ctx, {}, {
        leaveType: d.body.leaveType,
        startDate: d.body.startDate,
        endDate: d.body.endDate || d.body.startDate,
      });
      return sum + (preview.days ?? preview.workDays ?? 0);
    }, 0);
    const first = waiting[0];
    // 시안: '남은 연차'는 승인 대기 중인 건을 아직 빼지 않은 값, 승인되면 그만큼 줄어듭니다.
    const remain = bal.available + bal.reserved;
    const pend =
      days > 0 && first
        ? ` ${md(first.body.startDate)}${first.body.endDate && first.body.endDate !== first.body.startDate ? `${DASH}${Number(first.body.endDate.slice(8, 10))}` : ''} ${LEAVE_WORD[first.body.leaveType] || '휴가'} ${days}일이 승인 대기 중이라, 승인되면 ${remain - days}일이 남아요.`
        : '';
    return reply({
      answer: `남은 연차는 **${remain}일**이에요.${pend}`,
      links: [{ label: '내 연차 보기', path: '/attendance' }],
    });
  }

  function inbox(ctx) {
    const c = callRoute('GET', '/approval-inbox/counts', ctx);
    const n = c.todo ?? 0;
    return reply({
      answer: n ? `결재할 문서가 **${n}개** 있어요.` : '결재할 문서는 지금 없어요.',
      links: [{ label: '결재함 보기', path: '/approvals' }],
      source: '결재함 기준',
      answeredAt: hhmm(),
    });
  }

  function holidays() {
    return reply({
      answer: '12월에 남은 공휴일은 **12/25(금) 성탄절** 하루예요.',
      links: [{ label: '캘린더에서 보기', path: '/calendar' }],
    });
  }

  /** "22일 오후 반차 신청해 줘" → 신청서 초안 카드 */
  function leaveDraft(ctx, q) {
    const t = today();
    const dayNo = Number((q.match(/(\d{1,2})\s*일/) || [])[1]);
    const monthNo = Number((q.match(/(\d{1,2})\s*월/) || [])[1]);
    const month = monthNo || Number(t.slice(5, 7));
    const date = dayNo ? `${t.slice(0, 4)}-${String(month).padStart(2, '0')}-${String(dayNo).padStart(2, '0')}` : null;
    if (!date) {
      return {
        status: 'CLARIFY',
        refuseReason: null,
        answer: '며칠에 쓰실지 알려 주세요. 예: “22일 오후 반차 신청해 줘”',
        links: [],
        requestId: requestSeq++,
      };
    }
    const half = /오전/.test(q) ? 'HALF_AM' : /오후/.test(q) ? 'HALF_PM' : null;
    const leaveType = half || 'ANNUAL';
    const days = half ? 0.5 : 1;
    const bal = callRoute('GET', '/leave/balance', ctx, { year: Number(date.slice(0, 4)) });
    const remain = bal.available + bal.reserved;
    let approver = '';
    try {
      const line = callRoute('POST', '/approval-documents/line-preview', ctx, {}, { formCode: 'LEAVE' });
      const person = (line.finalLine || [])[0];
      approver = person?.name ? `${person.name}${person.title ? ` ${person.title}` : ''}` : '';
    } catch {
      approver = '';
    }
    const time = leaveType === 'HALF_AM' ? '09:00 - 14:00' : '14:00 - 18:00';
    const m = Number(date.slice(5, 7));
    return reply({
      answer: '신청서 초안을 만들었어요. 내용을 확인하고 직접 올려 주세요.',
      draft: {
        kind: 'LEAVE',
        title: `휴가 신청 · ${LEAVE_WORD[leaveType]}`,
        rows: [
          ['날짜', half ? `${m}월 ${Number(date.slice(8, 10))}일(${WD[dow(date)]}) ${time}` : `${m}월 ${Number(date.slice(8, 10))}일(${WD[dow(date)]})`],
          ['사용', `연차 ${days}일 · 남은 연차 ${remain}일 → ${remain - days}일`],
          ['결재', approver || '결재선 자동'],
          ['사유', null],
        ],
        edit: `/approvals/new?form=LEAVE&date=${date}`,
        payload: { formCode: 'LEAVE', body: { leaveType, startDate: date, endDate: date, reason: '' } },
      },
    });
  }

  /* ───────── 화면 속 AI 패널(프로젝트) ───────── */

  const projectOf = (id) => db.m4.projects.find((p) => p.id === Number(id));
  const keyOf = (t) => `${projectOf(t.projectId).key}-${t.no}`;
  const overdue = (t) => (t.status !== 'DONE' && t.endDate < today() ? Math.round((new Date(`${today()}T00:00:00Z`) - new Date(`${t.endDate}T00:00:00Z`)) / 86400000) : 0);

  function taskLine(t) {
    const names = t.assigneeIds.map((id) => userById(id)?.name).filter(Boolean);
    return {
      key: keyOf(t),
      id: t.id,
      projectId: t.projectId,
      title: t.title,
      due: overdue(t) ? `${overdue(t)}일 지남` : `${t.endDate.slice(5, 7)}/${t.endDate.slice(8, 10)}`,
      late: overdue(t) > 0,
      who: names.length > 1 ? `${names[0]} 외 ${names.length - 1}` : names[0] || '',
    };
  }

  function myWeek(ctx, projectId, onlyLate) {
    const p = projectOf(projectId);
    const [, sunday] = weekOf(today());
    const open = db.m4.tasks
      .filter((t) => t.projectId === p.id && t.status !== 'DONE')
      .sort((a, b) => a.endDate.localeCompare(b.endDate) || a.no - b.no);
    const late = open.filter((t) => overdue(t) > 0);
    const soon = open.filter((t) => overdue(t) === 0 && t.endDate <= sunday);
    const rows = (onlyLate ? late : [...late, ...soon]).map(taskLine);
    const mine = open.filter((t) => t.assigneeIds.includes(ctx.user.id) && t.endDate <= sunday);
    const sameDay = (() => {
      const byDate = new Map();
      mine.forEach((t) => byDate.set(t.endDate, [...(byDate.get(t.endDate) || []), keyOf(t)]));
      return [...byDate.values()].find((keys) => keys.length > 1);
    })();
    const note =
      !onlyLate && mine.length
        ? `${ctx.user.name} 님 업무가 ${mine.length}개예요.${sameDay ? ` ${sameDay.join('와 ')}가 같은 날 마감이에요.` : ''}`
        : null;
    return reply({
      answer: onlyLate
        ? late.length
          ? `기한 지난 업무는 **${late.length}개**예요.`
          : '기한 지난 업무는 없어요.'
        : `기한 지난 업무 [[${late.length}개]], 이번 주(${md(sunday)}까지) 마감 **${soon.length}개**예요.`,
      tasks: rows,
      note,
    });
  }

  const SPLIT_DESIGN = {
    'WF-11': [
      ['실패 횟수 세기와 5회 잠금', '정민우', '2026-12-09', true],
      ['관리자 잠금 풀기 화면', '정민우', '2026-12-11', true],
      ['잠금 안내 문구와 메일', '강태오', null, true],
      ['동시 로그인 실패 테스트', '최희운', '2026-12-14', true],
      ['로그인 기록 화면 만들기', null, null, false],
    ],
  };

  function splitTask(ctx, projectId, q) {
    const p = projectOf(projectId);
    const key = (q.match(/([A-Za-z]{2,6}-\d+)/) || [])[1]?.toUpperCase();
    const task = db.m4.tasks.find((t) => t.projectId === p.id && keyOf(t) === key);
    if (!task) {
      return {
        status: 'CLARIFY',
        refuseReason: null,
        answer: `쪼갤 업무 번호를 알려 주세요. 예: “${p.key}-11을 작은 업무로 쪼개 줘”`,
        links: [],
        requestId: requestSeq++,
      };
    }
    const names = (id) => userById(id)?.name;
    const idOf = (name) => (name ? db.users.find((u) => u.name === name)?.id ?? null : null);
    const items = (SPLIT_DESIGN[key] || [
      [`${task.title} 설계`, names(task.assigneeIds[0]), task.endDate, true],
      [`${task.title} 구현`, names(task.assigneeIds[0]), task.endDate, true],
      [`${task.title} 확인`, null, null, true],
    ]).map(([text, who, due, checked]) => ({ text, assigneeId: idOf(who), due, checked }));
    return reply({
      answer: `${key}을 ${items.length}개로 나눠 봤어요. 만들 것만 체크하고, 담당·마감을 확인해 주세요.`,
      split: { projectId: p.id, parentId: task.id, parentKey: key, items },
    });
  }

  function reportHint(projectId) {
    return reply({
      answer: '지난주 보고서 초안을 만들었어요. 문장을 고치고 올려 주세요.',
      links: [{ label: '주간 보고서 보기', path: `/projects/${projectId}/reports/new` }],
    });
  }

  /* ───────── 라우트 ───────── */

  route('POST', '/assistant/chat', (ctx) => {
    const q = String(ctx.body?.question || '').trim();
    if (!q) fail(400, 'INVALID_INPUT_VALUE', '질문을 입력해 주세요.');
    const projectId = ctx.body?.context?.projectId;
    if (projectId && projectOf(projectId)) {
      if (/쪼개|나눠|나누/.test(q)) return splitTask(ctx, projectId, q);
      if (/보고서/.test(q)) return reportHint(projectId);
      if (/기한.*(지난|넘)/.test(q)) return myWeek(ctx, projectId, true);
      if (/챙겨|이번 주.*(업무|할 일)|마감/.test(q)) return myWeek(ctx, projectId, false);
    }
    if (/(반차|연차|휴가)/.test(q) && /(신청|올려|써 ?줘|내 ?줘)/.test(q)) return leaveDraft(ctx, q);
    if (/휴가자|휴가인|누가.*휴가|팀.*휴가/.test(q)) return teamLeave(ctx);
    if (/연차|잔여|휴가.*(몇|남)/.test(q)) return myLeave(ctx);
    if (/결재/.test(q)) return inbox(ctx);
    if (/공휴일|휴일/.test(q)) return holidays();
    return {
      status: 'REFUSE',
      refuseReason: 'SCOPE',
      answer: '근태·연차·결재·팀 휴가·공휴일에 대해 물어봐 주세요. 그 밖의 내용은 아직 답할 수 없어요.',
      links: [],
      requestId: requestSeq++,
    };
  });

  route('POST', '/assistant/feedback', () => ({ ok: true }));
}
