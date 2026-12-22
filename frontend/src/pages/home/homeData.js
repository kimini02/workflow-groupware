const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' 두 날짜 사이 일수 (b - a) */
export const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000);

export const dday = (today, date) => {
  const n = daysBetween(today, date);
  return n === 0 ? 'D-DAY' : n > 0 ? `D-${n}` : `D+${-n}`;
};

/** 이름에서 성을 뺀 부분 (강태오 → 태오). 두 글자 이하면 그대로 */
export const firstName = (name = '') => (name.length >= 3 ? name.slice(1) : name);

/** 월 달력 칸(일요일 시작, 6주 이하). 칸: { date, day, inMonth } */
export function monthCells(year, month) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const lead = first.getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const total = Math.ceil((lead + days) / 7) * 7;
  return Array.from({ length: total }, (_, i) => {
    const d = new Date(Date.UTC(year, month - 1, 1 - lead + i));
    return {
      date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
      day: d.getUTCDate(),
      dow: d.getUTCDay(),
      inMonth: d.getUTCMonth() === month - 1,
    };
  });
}

/** 제목 '연차 · 12/17–12/18' 에서 날짜 범위 읽기 (없으면 null) */
export function rangeFromTitle(title, year) {
  const m = /(\d{1,2})\/(\d{1,2})(?:\D+(\d{1,2})\/(\d{1,2}))?/.exec(title || '');
  if (!m) return null;
  const from = `${year}-${pad(m[1])}-${pad(m[2])}`;
  const to = m[3] ? `${year}-${pad(m[3])}-${pad(m[4])}` : from;
  return { from, to };
}

export function eachDate(from, to) {
  const out = [];
  for (let d = from; d <= to; d = new Date(Date.parse(`${d}T00:00:00Z`) + 86400000).toISOString().slice(0, 10))
    out.push(d);
  return out;
}

/** 홈 브리핑 문장: DB가 사실이고 문장은 여기서만 만듭니다(AI 요약 자리 — 목업). */
export function buildBriefing({ today, tasks, mineDocs, teamWeek, userId }) {
  const soon = (tasks || []).filter((t) => {
    const n = daysBetween(today, t.endDate);
    return n >= 0 && n <= 2;
  });
  const dueToday = soon.filter((t) => t.endDate === today).length;
  const lines = [];
  lines.push(
    `${dueToday > 0 ? `오늘 마감인 일이 ${dueToday}건 있고` : '오늘 마감인 일은 없고'}, ${
      soon.length > 0
        ? `${DOW[new Date(`${today}T00:00:00Z`).getUTCDay() + 2 > 6 ? (new Date(`${today}T00:00:00Z`).getUTCDay() + 2) % 7 : new Date(`${today}T00:00:00Z`).getUTCDay() + 2]}요일까지 마감 ${soon.length}건이 있어요.`
        : '이번 주 안에 마감인 일도 없어요.'
    }`,
  );
  const waiting = (mineDocs || []).find((d) => d.status === 'IN_PROGRESS' && d.currentApprover);
  const leaveOf = teamWeek?.days?.flatMap((d) =>
    d.items.filter((e) => e.type !== 'TASK_DUE' && e.user.id !== userId).map((e) => ({ ...e, date: d.date })),
  )?.[0];
  const parts = [];
  if (waiting)
    parts.push(
      `올린 ${(waiting.title || '').split(' ')[0] || waiting.form.shortName}는 ${waiting.currentApprover.name} ${waiting.currentApprover.title} 승인 대기 중이며`,
    );
  if (leaveOf) {
    const dow = DOW[new Date(`${leaveOf.date}T00:00:00Z`).getUTCDay()];
    const when = leaveOf.type === 'HALF_AM' ? ' 오전' : leaveOf.type === 'HALF_PM' ? ' 오후' : '';
    parts.push(`${dow}요일${when}에는 ${leaveOf.user.name} 님이 ${leaveOf.type === 'LEAVE' ? '연차' : '반차'}예요.`);
  }
  if (parts.length)
    lines.push(
      parts
        .join(', ')
        .replace(/며, /, '며, ')
        .replace(/중이며$/, '중이에요.'),
    );
  return lines;
}
