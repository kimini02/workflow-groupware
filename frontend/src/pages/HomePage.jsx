import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { homeApi } from '@/api/home';
import { calendarApi } from '@/api/calendar';
import { approvalInboxApi } from '@/api/approval';
import { attendanceApi } from '@/api/attendance';
import { noticeApi } from '@/api/notice';
import { useAuthStore } from '@/store/authStore';
import { useShellStore } from '@/store/shellStore';
import { getErrorMessage } from '@/lib/errors';
import { getDisplayName } from '@/lib/roles';
import { EmptyState, PageLoader } from '@/components/ui';
import Flo from '@/components/assistant/Flo';
import { NotificationMenu, UserMenu } from '@/components/layout/HeaderParts';
import ProfileModal from '@/components/layout/ProfileModal';
import { useNavigation } from '@/components/layout/useNavigation';
import { WEEKDAYS } from './home/helpers';
import { buildBriefing, dday, daysBetween, eachDate, firstName, monthCells, rangeFromTitle } from './home/homeData';
import '@/pages/design/ToneHomeFinal.css';

const stop = (e) => e.preventDefault();
const pad = (n) => String(n).padStart(2, '0');
const mdDot = (date) => `${date.slice(5, 7)}.${date.slice(8, 10)}`;
const mdSlash = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;

/** 출근 인정 시각: 근무 시작 + 유예 분 ('~ 10:10') */
function lateLimit(schedule) {
  if (!schedule?.startTime) return '';
  const [h, m] = schedule.startTime.split(':').map(Number);
  const total = h * 60 + m + (schedule.lateGraceMin || 0);
  return `~ ${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

const Chevron = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

/** 결재선 한 줄: 나 › 박준서 › 인사팀 (이름이 없는 서버면 점만) */
function Stepper({ doc }) {
  const line = doc.line || [];
  if (line.length === 0) return <div className="step" />;
  return (
    <div className="step">
      {line.map((s, i) => (
        <span key={i} style={{ display: 'contents' }}>
          {i > 0 && <span className="sp" />}
          <b
            className={s.status === 'DONE' ? 'ok' : s.status === 'CURRENT' ? 'now' : s.status === 'REJECTED' ? '' : ''}
          >
            {s.status === 'DONE' ? '✓' : s.status === 'REJECTED' ? '✕' : i + 1}
          </b>
          <span className={s.status === 'CURRENT' ? 'nm' : undefined}>{s.label}</span>
        </span>
      ))}
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const messenger = useShellStore((s) => s.messengerUnread);
  const nav = useNavigation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [data, setData] = useState(null);
  const [extra, setExtra] = useState({ mine: [], events: [], board: [], notices: [] });
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [boardTab, setBoardTab] = useState('ALL');
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const home = await homeApi.get();
      setData(home);
      setError('');
      const year = Number(home.today?.workDate?.slice(0, 4)) || new Date().getFullYear();
      const month = Number(home.today?.workDate?.slice(5, 7)) || new Date().getMonth() + 1;
      const [mine, events, board, notices] = await Promise.allSettled([
        approvalInboxApi.list({ box: 'mine', page: 0, size: 10 }),
        calendarApi.events(year, month),
        noticeApi.recentBoard(),
        noticeApi.companyNews(),
      ]);
      setExtra({
        mine: mine.status === 'fulfilled' ? mine.value.content || [] : [],
        events: events.status === 'fulfilled' ? events.value || [] : [],
        board: board.status === 'fulfilled' ? board.value || [] : [],
        notices: notices.status === 'fulfilled' ? notices.value || [] : [],
      });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const today = data?.today?.workDate || new Date().toLocaleDateString('sv-SE');
  const [yy, mm] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];

  const marks = useMemo(() => {
    const map = new Map();
    const put = (date, kind) => {
      const cur = map.get(date) || new Set();
      cur.add(kind);
      map.set(date, cur);
    };
    extra.events
      .filter((e) => e.type === 'LEAVE')
      .forEach((e) => eachDate(e.start.slice(0, 10), e.end.slice(0, 10)).forEach((d) => put(d, 'mine')));
    extra.mine
      .filter((d) => d.status === 'IN_PROGRESS' && d.formCode === 'LEAVE')
      .forEach((d) => {
        const r = rangeFromTitle(d.title, yy);
        if (r) eachDate(r.from, r.to).forEach((x) => put(x, 'mine'));
      });
    data?.teamWeek?.days.forEach((d) =>
      d.items.filter((e) => e.type !== 'TASK_DUE' && e.user.id !== user?.id).forEach(() => put(d.date, 'team')),
    );
    return map;
  }, [extra, data, yy, user?.id]);

  // 내 할 일 목록: 업무(마감 순) + 결재(내가 올린 것 중 진행 중·최근 처리)
  const todos = useMemo(() => {
    if (!data) return [];
    const tasks = (data.myTasks?.items || []).map((t) => ({
      kind: 'task',
      id: `t${t.id}`,
      title: t.title,
      sub: `${t.key} · ${mdSlash(t.endDate)} 마감`,
      due: t.endDate,
      right: dday(today, t.endDate),
      late: daysBetween(today, t.endDate) <= 2,
      to: `/projects/${t.projectId}/board?taskId=${t.id}`,
    }));
    const docs = extra.mine.map((d) => ({
      kind: 'doc',
      id: `d${d.id}`,
      title: d.title,
      sub: `내가 올림 · ${mdDot(d.submittedAt || d.updatedAt).replace('.', '/')}${d.status === 'APPROVED' ? ' 승인' : ''}`,
      done: d.status !== 'IN_PROGRESS',
      right:
        d.status === 'IN_PROGRESS'
          ? '대기'
          : d.status === 'APPROVED'
            ? '승인'
            : d.status === 'REJECTED'
              ? '반려'
              : '회수',
      line: d.lineNames,
      to: `/approvals/${d.id}`,
      status: d.status,
    }));
    const pending = docs.filter((d) => !d.done);
    const finished = docs.filter((d) => d.done).slice(0, 1);
    const ordered = [...tasks.slice(0, 2), ...pending, ...tasks.slice(2), ...finished];
    return ordered;
  }, [data, extra.mine, today]);

  const briefing = useMemo(
    () =>
      data
        ? buildBriefing({
            today,
            tasks: data.myTasks?.items,
            mineDocs: data.approvals?.mine,
            teamWeek: data.teamWeek,
            userId: user?.id,
          })
        : [],
    [data, today, user?.id],
  );

  if (error && !data) return <EmptyState title="홈을 불러오지 못했습니다" description={error} />;
  if (!data) return <PageLoader />;

  const t = data.today;
  const name = getDisplayName(user);
  const leaveLeft = data.leave ? data.leave.available + (data.leave.reserved || 0) : null;
  const shown = todos.filter((x) => tab === 'all' || (tab === 'doc' ? x.kind === 'doc' : x.kind === 'task'));
  const counts = {
    all: todos.length,
    doc: todos.filter((x) => x.kind === 'doc').length,
    task: todos.filter((x) => x.kind === 'task').length,
  };
  const clock = async () => {
    setBusy(true);
    try {
      if (t?.canClockIn) await attendanceApi.clockIn();
      else if (t?.canClockOut) await attendanceApi.clockOut();
      await load();
    } finally {
      setBusy(false);
    }
  };
  const cells = monthCells(yy, mm);
  const kindFilter = { ALL: null, NOTICE: 'NOTICE', SURVEY: 'SURVEY', DOC: 'DOC' };
  const boardRows = extra.board.filter((b) => !kindFilter[boardTab] || b.filter === kindFilter[boardTab]);
  const todayTitle = `${mm}월 ${Number(today.slice(8, 10))}일 ${WEEKDAYS[new Date(`${today}T00:00:00Z`).getUTCDay()]}요일`;
  const ask = () => {
    const q = question.trim();
    navigate(q ? `/assistant?q=${encodeURIComponent(q)}` : '/assistant');
  };

  return (
    <div className="pg-ToneHomeFinal pg-home">
      <div className="band" />
      <div className="wrap">
        <header className="hd">
          <Link to="/home" className="logo">
            <i>W</i>WorkFlow
          </Link>
          <div className="srch">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            사람, 문서, 규정을 찾아보세요
            <span className="adv">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
                <circle cx="16" cy="7" r="2" />
                <circle cx="10" cy="17" r="2" />
              </svg>
              상세
            </span>
          </div>
          <div className="ic">
            <Link className="ib" to="/org-chart" aria-label="조직도">
              <svg viewBox="0 0 24 24">
                <rect x="9" y="3" width="6" height="5" rx="1" />
                <rect x="3" y="16" width="6" height="5" rx="1" />
                <rect x="15" y="16" width="6" height="5" rx="1" />
                <path d="M12 8v4M6 16v-4h12v4" />
              </svg>
            </Link>
            <Link className="ib" to="/chat" aria-label="메신저">
              <svg viewBox="0 0 24 24">
                <path d="M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1h-7l-4 3v-3H5a1 1 0 01-1-1V6a1 1 0 011-1z" />
                <path d="M8 10h8M8 13h5" />
              </svg>
              {messenger > 0 && <em>{messenger}</em>}
            </Link>
            <NotificationMenu home />
            <UserMenu home onOpenProfile={() => setProfileOpen(true)} />
          </div>
        </header>
        <nav className="nav">
          {nav.menus.map((m) => (
            <Link key={m.key} to={m.to} className={m.key === 'home' ? 'on' : undefined}>
              {m.label}
            </Link>
          ))}
          <a className="edit" href="#" onClick={stop}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <circle cx="16" cy="7" r="2" />
              <circle cx="10" cy="17" r="2" />
            </svg>
            홈 편집
          </a>
        </nav>

        <div className="cols">
          <div className="left">
            <div className="me">
              <div className="who">
                <div className="pic">
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    name.charAt(0)
                  )}
                </div>
                <div>
                  <b>
                    {name}
                    <small>{user?.position || ''}</small>
                  </b>
                  <span>{user?.department?.name || user?.departmentName || ''}</span>
                </div>
              </div>
              <div className="att">
                <div>
                  <small>오늘의 근태</small>
                  <b>
                    {t?.clockInAt ? (t.clockOutAt ? '퇴근' : '근무 중') : t?.leave ? '휴가' : '출근 전'}
                    <span>{t?.clockInAt ? `${t.clockInAt.slice(11, 16)} 출근` : lateLimit(t?.schedule)}</span>
                  </b>
                </div>
                {(t?.canClockIn || t?.canClockOut) && (
                  <button
                    type="button"
                    className="go"
                    onClick={clock}
                    disabled={busy}
                    style={{ border: 0, cursor: 'pointer' }}
                  >
                    {t.canClockIn ? '출근하기' : '퇴근하기'}
                  </button>
                )}
              </div>
              <div className="cnt">
                <div>
                  받은 결재
                  <b>
                    {data.approvals?.todoCount ?? 0}
                    <small>건</small>
                  </b>
                </div>
                <div>
                  받은 업무
                  <b>
                    {data.myTasks?.count ?? data.myTasks?.items.length ?? 0}
                    <small>건</small>
                  </b>
                </div>
                <div>
                  남은 연차
                  <b>
                    {leaveLeft ?? '-'}
                    <small>일</small>
                  </b>
                </div>
              </div>
            </div>
            <div className="lh">
              나의 메뉴
              <svg viewBox="0 0 24 24" aria-label="메뉴 편집">
                <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
                <circle cx="16" cy="7" r="2" />
                <circle cx="10" cy="17" r="2" />
              </svg>
            </div>
            <div className="tiles">
              {[
                [
                  '휴가 신청',
                  '/approvals/new?form=LEAVE',
                  <>
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4" />
                  </>,
                ],
                [
                  '기안하기',
                  '/approvals/new',
                  <>
                    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" />
                    <path d="M14 3v5h5M9 13h6M9 17h4" />
                  </>,
                ],
                [
                  '출퇴근 정정',
                  '/approvals/new?form=ATTENDANCE_FIX',
                  <>
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </>,
                ],
                [
                  '외근·출장',
                  '/approvals/new?form=FIELD_WORK',
                  <>
                    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </>,
                ],
                [
                  '조직도',
                  '/org-chart',
                  <>
                    <circle cx="9" cy="8" r="3.5" />
                    <path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14.5a6 6 0 013.5 5.5" />
                  </>,
                ],
              ].map(([label, to, icon]) => (
                <Link key={label} className="tl" to={to}>
                  <svg viewBox="0 0 24 24">{icon}</svg>
                  {label}
                </Link>
              ))}
              <a className="tl add" href="#" onClick={stop}>
                <svg viewBox="0 0 24 24">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                메뉴 추가
              </a>
            </div>
            <div className="lh" style={{ marginTop: 30 }}>
              업무 지원
            </div>
            <div className="sup">
              <Link to="/soon?name=사내 규정 및 서식">
                사내 규정 및 서식
                <Chevron />
              </Link>
              <Link to="/soon?name=IT 헬프데스크">
                IT 헬프데스크
                <Chevron />
              </Link>
              <Link to="/soon?name=그룹웨어 이용 안내">
                그룹웨어 이용 안내
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />
                </svg>
              </Link>
            </div>
          </div>

          <div className="mid">
            <section className="card brief">
              <div className="ch">
                <h2>오늘의 브리핑</h2>
                <span className="r">{todayTitle}</span>
              </div>
              <div className="hi">
                좋은 아침이에요, {firstName(name)} 님.
                <span className="mas">
                  <Flo mood="hello" size={46} />
                </span>
              </div>
              <p>
                {briefing.map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {line.split(/(\S+요일까지 마감 \d+건)/).map((part, j) => (j % 2 ? <b key={j}>{part}</b> : part))}
                  </span>
                ))}
              </p>
              <form
                className="ask"
                onSubmit={(e) => {
                  e.preventDefault();
                  ask();
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
                </svg>
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="업무에 대해 물어보세요. 예: 이번 달 남은 연차 알려 줘"
                  style={{
                    flex: 1,
                    border: 0,
                    outline: 0,
                    background: 'transparent',
                    font: 'inherit',
                    color: '#191f28',
                  }}
                />
                <button
                  type="submit"
                  aria-label="보내기"
                  style={{ marginLeft: 'auto', border: 0, background: 'none', padding: 0, cursor: 'pointer' }}
                >
                  <svg className="up" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 19V5M6 11l6-6 6 6" />
                  </svg>
                </button>
              </form>
            </section>

            <section className="card todo">
              <div className="ch">
                <h2>
                  내 할 일 <em>{counts.all}</em>
                </h2>
                <Link className="r" to="/approvals">
                  전체 보기
                  <Chevron />
                </Link>
              </div>
              <div className="tabs">
                {[
                  ['all', '전체'],
                  ['doc', '결재'],
                  ['task', '업무'],
                ].map(([k, label]) => (
                  <span
                    key={k}
                    className={tab === k ? 'on' : undefined}
                    onClick={() => setTab(k)}
                    style={{ cursor: 'pointer' }}
                  >
                    {label} {counts[k]}
                  </span>
                ))}
              </div>
              {shown.map((x) =>
                x.kind === 'task' ? (
                  <Link key={x.id} to={x.to} className="tr">
                    <span className="kd">업무</span>
                    <div style={{ gridColumn: '2/4' }}>
                      <div className="tt">{x.title}</div>
                      <div className="ts">{x.sub}</div>
                    </div>
                    <span className={`dd ${x.late ? 'red' : 'w'}`}>{x.right}</span>
                  </Link>
                ) : (
                  <Link key={x.id} to={x.to} className={`tr${x.done ? ' done' : ''}`}>
                    <span className="kd ap">결재</span>
                    <div>
                      <div className="tt">{x.title}</div>
                      <div className="ts">{x.sub}</div>
                    </div>
                    <Stepper doc={{ line: x.line }} />
                    <span className="dd w">{x.right}</span>
                  </Link>
                ),
              )}
            </section>

            <section className="card board">
              <div className="ch">
                <h2>사내 게시판</h2>
                <Link className="r" to="/notices">
                  더보기
                  <Chevron />
                </Link>
              </div>
              <div className="tabs" style={{ fontSize: 13 }}>
                {[
                  ['ALL', '전체'],
                  ['NOTICE', '공지사항'],
                  ['SURVEY', '설문'],
                  ['DOC', '업무 자료'],
                ].map(([k, label]) => (
                  <span
                    key={k}
                    className={boardTab === k ? 'on' : undefined}
                    onClick={() => setBoardTab(k)}
                    style={{ cursor: 'pointer' }}
                  >
                    {label}
                  </span>
                ))}
              </div>
              {boardRows.map((b) => (
                <div className="nb" key={b.id}>
                  <span className="k">{b.kind}</span>
                  <span>{b.title}</span>
                  <span className="d">{b.date}</span>
                </div>
              ))}
            </section>
          </div>

          <div className="right">
            <section className="card cal">
              <div className="ch">
                <h2>일정</h2>
                <Link className="r" to="/calendar">
                  캘린더
                  <Chevron />
                </Link>
              </div>
              <div className="mo">
                <svg viewBox="0 0 24 24" aria-label="이전 달">
                  <path d="M15 6l-6 6 6 6" />
                </svg>
                {yy}년 {mm}월
                <svg viewBox="0 0 24 24" aria-label="다음 달">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </div>
              <div className="cg">
                {WEEKDAYS.map((w, i) => (
                  <span
                    key={w}
                    className="w"
                    style={i === 0 ? { color: '#e03a3e' } : i === 6 ? { color: '#1b64da' } : undefined}
                  >
                    {w}
                  </span>
                ))}
                {cells.map((c) => {
                  const m = marks.get(c.date);
                  const cls = [
                    'd',
                    !c.inMonth && 'gh',
                    c.inMonth && c.dow === 0 && 'sun',
                    c.inMonth && c.dow === 6 && 'sat',
                    c.date === today && 'today',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <span key={c.date} className={cls}>
                      <b>{c.day}</b>
                      {c.inMonth && m && <i style={{ background: m.has('mine') ? '#1b64da' : '#e08a2c' }} />}
                    </span>
                  );
                })}
              </div>
              <div className="lg">
                <span>
                  <i style={{ background: '#1b64da' }} />내 휴가
                </span>
                <span>
                  <i style={{ background: '#e08a2c' }} />
                  팀원 휴가
                </span>
              </div>
              <div className="tdy">
                <b>오늘의 일정</b>
                <span>등록된 일정 없음</span>
              </div>
            </section>

            <section className="card news">
              <div className="ch">
                <h2>회사 소식</h2>
                <Link className="r" to="/notices">
                  전체
                  <Chevron />
                </Link>
              </div>
              <div style={{ marginTop: 8 }}>
                {extra.notices.map((n) => (
                  <Link key={n.id} className="li" to="/notices">
                    <span className="kd">{n.kind}</span>
                    <span>{n.title}</span>
                    <span className="d">{n.date}</span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="card team">
              <div className="ch">
                <h2>이번 주 우리 팀</h2>
                <span className="r">
                  {data.teamWeek ? `${mdDot(data.teamWeek.from)}–${mdDot(data.teamWeek.to)}` : ''}
                </span>
              </div>
              <div style={{ marginTop: 8 }}>
                {(data.teamWeek?.days || []).flatMap((d) =>
                  d.items
                    .filter((e) => e.type !== 'TASK_DUE')
                    .map((e, i) => (
                      <div className="tm" key={`${d.date}${e.user.id}${i}`}>
                        <span className="dt">
                          {WEEKDAYS[new Date(`${d.date}T00:00:00Z`).getUTCDay()]}
                          <b>{Number(d.date.slice(8, 10))}</b>
                        </span>
                        <span>{e.user.name}</span>
                        <span className="k">
                          <i />
                          {e.type === 'HALF_AM' ? '오전 반차' : e.type === 'HALF_PM' ? '오후 반차' : '연차'}
                        </span>
                      </div>
                    )),
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
      <footer className="ft">
        © WorkFlow. All rights reserved.
        <span>
          <a href="#" onClick={stop}>
            사내 업무 포털
          </a>
          <span>|</span>
          <a href="#" onClick={stop}>
            이용 안내
          </a>
        </span>
      </footer>
      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} user={user} />
    </div>
  );
}
