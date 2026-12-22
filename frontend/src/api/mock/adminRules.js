/**
 * V2-UI-02 목업: 관리자 센터 · 근무 시간(⑦-14d) · 회사 설정(⑦-14e)
 * 실제 서버에 아직 없는 API라 목업만 있습니다. 요청·응답 모양은 src/api/adminRules.js 의 주석을 봅니다.
 */
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n) => String(n).padStart(2, '0');
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function installAdminRules({ route, db, fail, need, created, userById, deptById }) {
  const today = () => new Date();
  const nextMonday = () => {
    const d = today();
    d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
    return ymd(d);
  };

  /* ───────── 근무 시간 정책 ───────── */
  const nameToId = (name) => db.users.find((u) => u.name === name)?.id;
  const deptByName = (name) => db.departments.find((d) => d.name === name)?.id;
  const sched = db.design
    ? { startTime: '09:00', endTime: '18:00', lateGraceMin: 10 }
    : db.defaultSchedule || { startTime: '09:00', endTime: '18:00', lateGraceMin: 10 };

  const base = {
    kind: 'FIXED',
    start: '09:00',
    end: '18:00',
    flexFrom: '08:00',
    flexTo: '10:00',
    hours: 8,
    graceMin: 10,
    breakStart: '12:00',
    breakEnd: '13:00',
    days: [1, 2, 3, 4, 5],
    halfCutoff: '14:00',
    targets: [],
    effectiveFrom: '2026-01-01',
    reason: '',
  };
  const policies = [
    {
      ...base,
      id: 1,
      name: '회사 기본',
      isDefault: true,
      start: sched.startTime,
      end: sched.endTime,
      graceMin: sched.lateGraceMin,
    },
  ];
  if (db.design) {
    policies.push(
      {
        ...base,
        id: 2,
        name: '오후 시작 근무',
        start: '10:00',
        end: '19:00',
        breakStart: '13:00',
        breakEnd: '14:00',
        halfCutoff: '15:00',
        targets: [{ type: 'DEPT', id: deptByName('플랫폼개발팀') }],
        effectiveFrom: '2026-12-14',
      },
      {
        ...base,
        id: 3,
        name: '시차 출퇴근',
        kind: 'FLEX',
        flexFrom: '08:00',
        flexTo: '10:00',
        hours: 8,
        targets: [{ type: 'DEPT', id: deptByName('디자인팀') }],
        effectiveFrom: '2026-11-02',
      },
      {
        ...base,
        id: 4,
        name: '이른 출근 근무',
        start: '08:00',
        end: '17:00',
        targets: [{ type: 'USER', id: nameToId('윤서아') }],
        effectiveFrom: '2026-10-05',
      },
    );
  }
  let policySeq = 10;

  const members = () => db.users.filter((u) => u.status === 'ACTIVE');
  const subtree = (id) => {
    const out = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      db.departments.forEach((d) => {
        if (d.parentId && out.has(d.parentId) && !out.has(d.id)) {
          out.add(d.id);
          grew = true;
        }
      });
    }
    return out;
  };
  const deptIdsOf = (p) => {
    const ids = new Set();
    p.targets.filter((t) => t.type === 'DEPT').forEach((t) => subtree(t.id).forEach((i) => ids.add(i)));
    return ids;
  };
  /** 직원 지정 → 팀 지정 → 회사 기본 (한 사람에게는 하나만) */
  const policyOf = (u, list = policies) =>
    list.find((p) => p.targets.some((t) => t.type === 'USER' && t.id === u.id)) ||
    list.find((p) => !p.isDefault && deptIdsOf(p).has(u.departmentId)) ||
    list.find((p) => p.isDefault);
  const whoOf = (p, list = policies) => {
    if (p.isDefault) {
      const n = members().filter((u) => policyOf(u, list).id === p.id).length;
      return `지정 없는 사원 ${n}명`;
    }
    const names = p.targets
      .map((t) => (t.type === 'DEPT' ? deptById(t.id)?.name : userById(t.id)?.name))
      .filter(Boolean);
    const n = members().filter((u) => policyOf(u, list).id === p.id).length;
    const onlyUsers = p.targets.length > 0 && p.targets.every((t) => t.type === 'USER');
    if (onlyUsers && names.length <= 2) return names.join(', ');
    return `${names[0] || '대상 없음'}${names.length > 1 ? ` 외 ${names.length - 1}곳` : ''} ${n}명`;
  };
  const daysText = (days) => {
    const s = [...days].sort((a, b) => a - b);
    const lbl = (d) => WD[d % 7];
    const contiguous = s.length > 1 && s.every((d, i) => i === 0 || d === s[i - 1] + 1);
    return contiguous ? `${lbl(s[0])}–${lbl(s[s.length - 1])}` : s.map(lbl).join('·');
  };
  const timeText = (p) =>
    p.kind === 'FLEX'
      ? `${p.flexFrom}–${p.flexTo} 출근 · ${p.hours}시간`
      : `${p.start} – ${p.end} · ${daysText(p.days)}`;
  const view = (p) => ({
    ...p,
    targets: p.targets.map((t) => ({
      ...t,
      name: (t.type === 'DEPT' ? deptById(t.id)?.name : userById(t.id)?.name) || '',
    })),
    timeText: timeText(p),
    who: whoOf(p),
  });

  const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
  const validate = (b) => {
    if (
      ![b.start, b.end, b.flexFrom, b.flexTo, b.breakStart, b.breakEnd, b.halfCutoff].every((t) => TIME.test(t || ''))
    )
      fail(400, 'INVALID_INPUT_VALUE', '시각은 09:00 같은 모양으로 적어 주세요.');
    if (!String(b.name || '').trim()) fail(400, 'INVALID_INPUT_VALUE', '근무 시간 이름을 적어 주세요.');
    if (b.kind === 'FIXED' && toMin(b.start) >= toMin(b.end))
      fail(400, 'INVALID_INPUT_VALUE', '퇴근 시각이 출근 시각보다 늦어야 해요.');
    if (b.kind === 'FLEX' && toMin(b.flexFrom) >= toMin(b.flexTo))
      fail(400, 'INVALID_INPUT_VALUE', '출근 가능 시간대를 확인해 주세요.');
    if (!Array.isArray(b.days) || !b.days.length) fail(400, 'INVALID_INPUT_VALUE', '근무일을 하나 이상 골라 주세요.');
  };
  const clean = (b, prev = {}) => ({
    ...base,
    ...prev,
    name: String(b.name).trim(),
    kind: b.kind === 'FLEX' ? 'FLEX' : 'FIXED',
    start: b.start ?? base.start,
    end: b.end ?? base.end,
    flexFrom: b.flexFrom ?? base.flexFrom,
    flexTo: b.flexTo ?? base.flexTo,
    hours: Number(b.hours) || 8,
    graceMin: Number(b.graceMin) || 0,
    breakStart: b.breakStart ?? base.breakStart,
    breakEnd: b.breakEnd ?? base.breakEnd,
    days: b.days,
    halfCutoff: b.halfCutoff ?? base.halfCutoff,
    targets: prev.isDefault ? [] : (b.targets || []).map((t) => ({ type: t.type, id: Number(t.id) })),
    effectiveFrom: b.effectiveFrom || nextMonday(),
    reason: String(b.reason || ''),
  });

  route('GET', '/work-rules/hours', (ctx) => {
    need(ctx, 'EMPLOYEE', 'V');
    return { policies: policies.map(view), defaultEffectiveFrom: nextMonday() };
  });

  route('POST', '/work-rules/hours', (ctx) => {
    need(ctx, 'EMPLOYEE', 'C');
    validate(ctx.body);
    const p = { ...clean(ctx.body), id: policySeq++, isDefault: false };
    policies.push(p);
    return created(view(p));
  });

  route('PUT', '/work-rules/hours/:id', (ctx) => {
    need(ctx, 'EMPLOYEE', 'U');
    const p =
      policies.find((x) => x.id === Number(ctx.path.id)) || fail(404, 'NOT_FOUND', '근무 시간을 찾을 수 없어요.');
    validate(ctx.body);
    Object.assign(p, clean(ctx.body, p));
    return view(p);
  });

  route('DELETE', '/work-rules/hours/:id', (ctx) => {
    need(ctx, 'EMPLOYEE', 'U');
    const i = policies.findIndex((x) => x.id === Number(ctx.path.id));
    if (i < 0) fail(404, 'NOT_FOUND', '근무 시간을 찾을 수 없어요.');
    if (policies[i].isDefault) fail(409, 'DEFAULT_POLICY', '회사 기본 근무 시간은 지울 수 없어요.');
    policies.splice(i, 1);
    return null;
  });

  /** 저장하기 전에 바뀌는 사람·판정을 미리 계산합니다 (body: 편집 중인 정책, id 는 없을 수 있음) */
  route('POST', '/work-rules/hours/preview', (ctx) => {
    need(ctx, 'EMPLOYEE', 'V');
    const draft = ctx.body || {};
    const draftId = Number(draft.id) || -1;
    const effective = draft.effectiveFrom || nextMonday();
    const draftPolicy = {
      ...clean({ ...draft, name: draft.name || '새 근무 시간' }, policies.find((p) => p.id === draftId) || {}),
      id: draftId,
      isDefault: Boolean(draft.isDefault),
    };
    const after = policies.some((p) => p.id === draftId)
      ? policies.map((p) => (p.id === draftId ? draftPolicy : p))
      : [...policies, draftPolicy];
    const changed = [];
    const excluded = [];
    members().forEach((u) => {
      const before = policyOf(u);
      const next = policyOf(u, after);
      if (next.id === draftId && before.id !== draftId) changed.push({ u, before });
      if (!draftPolicy.isDefault && draftPolicy.targets.length) {
        const wanted =
          deptIdsOf(draftPolicy).has(u.departmentId) &&
          !draftPolicy.targets.some((t) => t.type === 'USER' && t.id === u.id);
        const personal = policies.find(
          (p) => p.id !== draftId && p.targets.some((t) => t.type === 'USER' && t.id === u.id),
        );
        if (wanted && personal) excluded.push({ u, personal });
      }
    });
    // 같은 정책을 고치는 경우: 이미 이 정책이던 사람 중 시간이 바뀌는 사람도 센다
    const editing = policies.find((p) => p.id === draftId);
    const sameCount = editing ? members().filter((u) => policyOf(u, after).id === draftId).length : changed.length;
    const baseline = editing || policyOf(changed[0]?.u || members()[0]);
    const oldP = changed[0]?.before || policies.find((p) => p.isDefault);
    const fmtStart = (p) => (p.kind === 'FLEX' ? p.flexFrom : p.start);
    const fmtEnd = (p) => (p.kind === 'FLEX' ? fromMin(toMin(p.flexFrom) + p.hours * 60) : p.end);
    const from = new Date(`${effective}T00:00:00`);
    const prevDay = new Date(from);
    do prevDay.setDate(prevDay.getDate() - 1);
    while ([0, 6].includes(prevDay.getDay()));
    const label = (d) => `${d.getMonth() + 1}/${d.getDate()} (${WD[d.getDay()]})`;
    const until = (p) => fromMin(toMin(p.kind === 'FLEX' ? p.flexFrom : p.start) + (p.graceMin || 0));
    const check = 9 * 60 + 24;
    const verdict = (p) => (check <= toMin(until(p)) ? 'ok' : 'late');
    const notes = excluded
      .slice(0, 2)
      .map((x) => `${x.u.name}님은 직원 지정 근무 시간(${x.personal.name})이 있어 제외됩니다.`);
    if (db.design && members().some((u) => u.name === '최희운' && policyOf(u, after).id === draftId))
      notes.push('최희운님의 12/16 오전 반차는 새 기준으로 판정하고, 본인에게 알립니다.');
    const day = new Date(from);
    day.setDate(day.getDate() - 1);
    notes.push(`${day.getMonth() + 1}월 ${day.getDate()}일까지의 기록은 기존 기준으로 유지됩니다.`);
    return {
      effectiveFrom: effective,
      changedCount: sameCount,
      before: { start: fmtStart(oldP), end: fmtEnd(oldP), name: oldP.name },
      after: { start: fmtStart(draftPolicy), end: fmtEnd(draftPolicy), name: draftPolicy.name },
      notes,
      judge: [
        { date: label(prevDay), rule: `${oldP.name} · ${until(oldP)}까지`, result: verdict(oldP) },
        {
          date: label(from),
          rule: `${draftPolicy.name.replace(/ 근무$/, '')} · ${until(draftPolicy)}까지`,
          result: verdict(draftPolicy),
        },
      ],
      baseline: baseline?.name,
      targetUserIds: members()
        .filter((u) => policyOf(u, after).id === draftId)
        .map((u) => u.id),
    };
  });

  /* ───────── 회사 설정: 초과근무 ───────── */
  const overtime = {
    deadline: 'BEFORE',
    saturday: 'OVERTIME',
    weeklyAlertHours: 48,
    effectiveFrom: '2026-12-14',
  };
  const OT_LABEL = { BEFORE: '근무 전', NEXT_DAY: '다음 근무일' };

  route('GET', '/company/settings/overtime', (ctx) => {
    need(ctx, 'EMPLOYEE', 'V');
    return {
      settings: { ...overtime },
      headcount: members().length,
      nextEffectiveFrom: nextMonday(),
      notes: db.design
        ? [
            '사원 화면에 이번 주 남은 연장 가능 시간이 표시됩니다.',
            '처리 중인 신청 1건(정민우 12/10)은 영향이 없습니다.',
            '마감한 달에는 적용되지 않습니다.',
          ]
        : [
            '사원 화면에 이번 주 남은 연장 가능 시간이 표시됩니다.',
            '처리 중인 신청은 영향이 없습니다.',
            '마감한 달에는 적용되지 않습니다.',
          ],
      labels: OT_LABEL,
    };
  });

  route('PUT', '/company/settings/overtime', (ctx) => {
    need(ctx, 'EMPLOYEE', 'U');
    const b = ctx.body || {};
    if (!['BEFORE', 'NEXT_DAY'].includes(b.deadline)) fail(400, 'INVALID_INPUT_VALUE', '신청 기한을 골라 주세요.');
    if (!['OVERTIME', 'HOLIDAY'].includes(b.saturday))
      fail(400, 'INVALID_INPUT_VALUE', '토요일 근무 계산 방식을 골라 주세요.');
    const h = Number(b.weeklyAlertHours);
    if (!(h >= 30 && h <= 52)) fail(400, 'INVALID_INPUT_VALUE', '알림 시간은 30~52시간 사이로 정해 주세요.');
    Object.assign(overtime, {
      deadline: b.deadline,
      saturday: b.saturday,
      weeklyAlertHours: h,
      effectiveFrom: b.effectiveFrom || nextMonday(),
    });
    return { settings: { ...overtime } };
  });

  /* ───────── 회사 설정: 수당 · 외근·출장·재택 · 휴가 · 근태 마감 (같은 모양, 칸 구성은 화면 쪽 TAB_SPECS) ───────── */
  const TAB_DEFAULTS = {
    pay: { monthlyHours: 209, unit: 10, holidayOver8: 'ON', payDay: 25 },
    field: { fieldClockIn: 'AUTO', tripHours: 8, remote: 'ALLOW', remoteWeekly: 2, remoteClock: 'AUTO' },
    leave: { basis: 'HIRE', halfDay: 'ALLOW', carryDays: 5, alertMonths: 6 },
    close: { closeDay: 5, reopen: 'HR', remindDays: 3 },
  };
  const tabState = Object.fromEntries(
    Object.entries(TAB_DEFAULTS).map(([key, value]) => [key, { ...value, effectiveFrom: '2026-12-14' }]),
  );
  const TAB_NOTES = {
    pay: ['이미 마감한 달의 수당은 다시 계산하지 않습니다.', '직원 화면의 예상 수당 금액에 바로 반영됩니다.'],
    field: ['이미 승인된 외근·출장·재택 신청에는 영향이 없습니다.', '근무 시간 계산에 쓰는 하루 인정 시간이 바뀝니다.'],
    leave: ['이미 부여된 연차는 바뀌지 않습니다.', '처리 중인 휴가 신청에는 영향이 없습니다.'],
    close: ['이미 마감한 달에는 적용되지 않습니다.', '다음 마감부터 새 기준일로 안내합니다.'],
  };
  const tabOf = (ctx) =>
    TAB_DEFAULTS[ctx.path.tab] ? ctx.path.tab : fail(404, 'COMPANY_SETTING_NOT_FOUND', '설정을 찾을 수 없습니다.');
  route('GET', '/company/settings/:tab', (ctx) => {
    need(ctx, 'EMPLOYEE', 'V');
    const tab = tabOf(ctx);
    return {
      settings: { ...tabState[tab] },
      headcount: members().length,
      nextEffectiveFrom: nextMonday(),
      notes: TAB_NOTES[tab],
    };
  });
  route('PUT', '/company/settings/:tab', (ctx) => {
    need(ctx, 'EMPLOYEE', 'U');
    const tab = tabOf(ctx);
    const next = { ...tabState[tab] };
    Object.keys(TAB_DEFAULTS[tab]).forEach((key) => {
      if (ctx.body?.[key] !== undefined) next[key] = ctx.body[key];
    });
    next.effectiveFrom = ctx.body?.effectiveFrom || nextMonday();
    tabState[tab] = next;
    return { settings: { ...next } };
  });
}
