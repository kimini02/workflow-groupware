import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { attendanceApi } from '@/api/attendance';
import { approvalInboxApi } from '@/api/approval';
import { leaveApi } from '@/api/leave';
import { useAuthStore } from '@/store/authStore';
import { useShellStore } from '@/store/shellStore';
import { MENU } from '@/lib/permissions';
import { dayCode, shiftMonth, thisMonth, timeOf, todayLocal } from '@/lib/attendance';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { Button, EmptyState, Modal, PageLoader } from '@/components/ui';
import { eachDate, rangeFromTitle } from '@/pages/home/homeData';
import '@/pages/design/ToneAttendanceB.css';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n) => String(n).padStart(2, '0');
const md = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
const mins = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const dow = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
const STATUS_LABEL = { IN_PROGRESS: '대기', APPROVED: '승인', REJECTED: '반려', WITHDRAWN: '회수' };

const Chev = ({ d = 'M9 6l6 6-6 6', label, size }) => (
  <svg
    className="i"
    viewBox="0 0 24 24"
    aria-label={label}
    aria-hidden={label ? undefined : true}
    style={size ? { width: size, height: size } : undefined}
  >
    <path d={d} />
  </svg>
);

/** 한 달 달력 칸 (일요일 시작, 앞뒤 달 날짜는 흐리게) */
function buildCells(month, daysByDate, pending, today) {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [];
  const prevLast = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
  for (let i = first - 1; i >= 0; i -= 1) cells.push({ key: `p${i}`, n: prevLast - i, cls: 'gh' });
  for (let n = 1; n <= last; n += 1) {
    const date = `${month}-${pad(n)}`;
    const d = daysByDate.get(date);
    const w = dow(date);
    const cell = { key: date, n, date, cls: [w === 0 && 'sun', w === 6 && 'sat'].filter(Boolean).join(' ') };
    if (date === today) cell.cls += ' today';
    if (d?.holidayName && d.dayType === 'HOLIDAY' && w !== 0 && w !== 6) {
      cell.cls += ' hol';
      cell.chip = d.holidayName;
      cell.cc = 'ho';
    }
    if (d) {
      const code = dayCode(d, today);
      if (d.clockInAt) cell.tm = `${timeOf(d.clockInAt)} – ${d.clockOutAt ? timeOf(d.clockOutAt) : ''}`.trim();
      if (d.clockInAt && !d.clockOutAt && code === 'MISSING') cell.tm = `${timeOf(d.clockInAt)} – 퇴근 기록 없음`;
      if (code === 'LATE' || (code === 'MISSING' && d.inResult === 'LATE')) {
        cell.st = '지각';
        cell.sc = '#e03a3e';
        cell.dot = '#e03a3e';
      } else if (d.fixDocument) cell.st = '정정 승인';
      else if (d.note) cell.st = d.note;
      if (date === today && !d.clockInAt && d.dayType === 'WORKDAY') {
        cell.st = '출근 전';
        cell.sc = '#6b7684';
      }
      if (d.dayType === 'LEAVE') {
        cell.chip = '연차';
        cell.cc = 'lv';
      } else if (d.dayType === 'HALF_AM' || d.dayType === 'HALF_PM') {
        cell.chip = d.dayType === 'HALF_AM' ? '오전 반차' : '오후 반차';
        cell.cc = 'lv';
      }
    }
    if (pending.has(date)) {
      cell.chip = '연차 · 대기';
      cell.cc = 'wait';
    }
    cells.push(cell);
  }
  const rest = (7 - (cells.length % 7)) % 7;
  for (let n = 1; n <= rest; n += 1) cells.push({ key: `n${n}`, n, cls: 'gh' });
  return cells;
}

export default function MyAttendancePage() {
  const canClock = useAuthStore((s) => s.can(MENU.MY_ATTENDANCE, 'C'));
  const canDraft = useAuthStore((s) => s.can(MENU.APPROVAL_DRAFT, 'C'));
  const loadShell = useShellStore((s) => s.load);
  const [today, setToday] = useState(null);
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [balance, setBalance] = useState(null);
  const [requests, setRequests] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [view, setView] = useState('cal');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [confirmEarly, setConfirmEarly] = useState(false);

  const loadToday = useCallback(
    () =>
      attendanceApi
        .today()
        .then(setToday)
        .catch((err) => setError(getErrorMessage(err))),
    [],
  );
  const loadMonth = useCallback(
    () =>
      attendanceApi
        .me(month)
        .then(setData)
        .catch((err) => setError(getErrorMessage(err))),
    [month],
  );

  useEffect(() => {
    loadToday();
    leaveApi
      .balance(Number(thisMonth().slice(0, 4)))
      .then(setBalance)
      .catch(() => {});
    // 최근 신청 내역: 전용 API, 없으면 내가 올린 결재 문서로 대신
    attendanceApi
      .recentRequests()
      .then(setRequests)
      .catch(() =>
        approvalInboxApi
          .list({ box: 'mine', page: 0, size: 4 })
          .then((r) =>
            setRequests(
              (r.content || []).map((d) => ({
                id: d.id,
                title: d.title,
                sub: (d.submittedAt || '').slice(5, 10).replace('-', '/'),
                status: d.status,
                statusLabel: STATUS_LABEL[d.status],
              })),
            ),
          )
          .catch(() => {}),
      );
    approvalInboxApi
      .list({ box: 'mine', page: 0, size: 30 })
      .then((r) =>
        setPendingLeaves((r.content || []).filter((d) => d.formCode === 'LEAVE' && d.status === 'IN_PROGRESS')),
      )
      .catch(() => {});
  }, [loadToday]);
  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  const act = async (kind) => {
    setBusy(kind);
    try {
      const updated = kind === 'in' ? await attendanceApi.clockIn() : await attendanceApi.clockOut();
      setToday(updated);
      toast.success(
        `${kind === 'in' ? '출근' : '퇴근'}했습니다 (${timeOf(kind === 'in' ? updated.clockInAt : updated.clockOutAt)})`,
      );
      if (month === thisMonth()) loadMonth();
      loadShell?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
      loadToday();
    } finally {
      setBusy('');
      setConfirmEarly(false);
    }
  };
  const onClockOut = () => (today?.earlyIfNow && !today.clockOutAt ? setConfirmEarly(true) : act('out'));

  const year = Number(month.slice(0, 4));
  const pendingDates = useMemo(() => {
    const set = new Set();
    pendingLeaves.forEach((d) => {
      const r = rangeFromTitle(d.title, year);
      if (r) eachDate(r.from, r.to).forEach((x) => set.add(x));
    });
    return set;
  }, [pendingLeaves, year]);
  const pendingRange = useMemo(() => {
    const dates = [...pendingDates].sort();
    if (dates.length === 0) return '';
    const f = dates[0];
    const l = dates[dates.length - 1];
    return f === l ? md(f) : `${md(f)}~${Number(l.slice(8, 10))}`;
  }, [pendingDates]);

  const todayStr = today?.workDate || todayLocal();
  const cells = useMemo(
    () => (data ? buildCells(month, new Map(data.days.map((d) => [d.date, d])), pendingDates, todayStr) : []),
    [data, month, pendingDates, todayStr],
  );

  if (error && !today) return <EmptyState title="근태를 불러오지 못했습니다" description={error} />;
  if (!today || !data) return <PageLoader />;

  const s = data.summary;
  const worked = data.days.filter((d) => d.clockInAt && d.clockOutAt);
  const workMin = worked.reduce(
    (sum, d) => sum + Math.max(0, mins(timeOf(d.clockOutAt)) - mins(timeOf(d.clockInAt)) - 60),
    0,
  );
  const missing = [...data.days].reverse().find((d) => d.outResult === 'MISSING' && d.date < todayStr);
  const sched = today.schedule;
  const limit = (() => {
    const t = mins(sched.startTime) + (sched.lateGraceMin || 0);
    return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
  })();
  const [cy, cm] = todayStr.split('-').map(Number);
  const closeDate = new Date(Date.UTC(cm === 12 ? cy + 1 : cy, cm === 12 ? 0 : cm, 5));
  const closeLeft = Math.round((closeDate - new Date(`${todayStr}T00:00:00Z`)) / 86400000);
  const closeText = `${closeDate.getUTCMonth() + 1}월 ${closeDate.getUTCDate()}일(${WEEK[closeDate.getUTCDay()]}) · ${closeLeft}일 남음`;
  const clockLabel = today.clockOutAt
    ? '퇴근'
    : today.clockInAt
      ? '근무 중'
      : today.dayType === 'LEAVE'
        ? '휴가'
        : '출근 전';
  const granted = balance?.granted || 0;
  const reservedDays = balance?.reserved || 0;
  const left = balance ? balance.available + reservedDays : null;
  const usedDays = balance?.used || 0;
  const fixUrl = (date) => `/approvals/new?form=ATTENDANCE_FIX${date ? `&date=${date}` : ''}`;
  const monthNum = Number(month.slice(5, 7));

  return (
    <div className="pg-ToneAttendanceB pg-root">
      <main className="main">
        <div className="crumb">
          근태·휴가
          <Chev />
          <b>내 근태</b>
        </div>
        <div className="tt">
          <h1>내 근태</h1>
          <Link className="ex" to="/attendance/monthly">
            <svg className="i" viewBox="0 0 24 24" style={{ width: '14px', height: '14px' }}>
              <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
            </svg>
            근태 기록 내보내기
          </Link>
        </div>
        <div className="sum">
          <span>
            근무 <b>{s.present}일</b>
          </span>
          <span>
            근무 시간{' '}
            <b>
              {Math.floor(workMin / 60)}시간 {pad(workMin % 60)}분
            </b>
            {missing && <em> {md(missing.date)} 제외</em>}
          </span>
          <span>
            지각 <b className="red">{s.late}회</b>
          </span>
          <span>
            남은 연차 <b>{left ?? '-'}일</b>
          </span>
          {missing && canDraft && (
            <Link className="todo" to={fixUrl(missing.date)}>
              {md(missing.date)} 퇴근 기록 없음 · 정정 신청 ›
            </Link>
          )}
        </div>
        <div className="body">
          <section>
            <div className="ch">
              <h3>
                {year}년 {monthNum}월
              </h3>
              <div className="arw">
                <span onClick={() => setMonth((m) => shiftMonth(m, -1))} style={{ cursor: 'pointer' }}>
                  <Chev d="M15 6l-6 6 6 6" label="이전 달" size="15px" />
                </span>
                <span onClick={() => setMonth((m) => shiftMonth(m, 1))} style={{ cursor: 'pointer' }}>
                  <Chev label="다음 달" size="15px" />
                </span>
              </div>
              <span className="btn-s" onClick={() => setMonth(thisMonth())} style={{ cursor: 'pointer' }}>
                오늘
              </span>
              <div className="tg">
                <span
                  className={view === 'cal' ? 'on' : undefined}
                  onClick={() => setView('cal')}
                  style={{ cursor: 'pointer' }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M3 10h18M8 3v4M16 3v4" />
                  </svg>
                  달력
                </span>
                <span
                  className={view === 'list' ? 'on' : undefined}
                  onClick={() => setView('list')}
                  style={{ cursor: 'pointer' }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
                  </svg>
                  목록
                </span>
              </div>
            </div>
            {view === 'cal' ? (
              <div className="cal">
                {WEEK.map((w, i) => (
                  <span
                    key={w}
                    className="w"
                    style={i === 0 ? { color: '#e03a3e' } : i === 6 ? { color: '#2f6fd0' } : undefined}
                  >
                    {w}
                  </span>
                ))}
                {cells.map((c) => (
                  <div key={c.key} className={`cell ${c.cls}`}>
                    <span className="n">{c.n}</span>
                    {c.tm && <span className="tm">{c.tm}</span>}
                    {c.st && (
                      <span className="st" style={{ color: c.sc || '#4e5968' }}>
                        <i style={{ background: c.dot || 'transparent' }} />
                        {c.st}
                      </span>
                    )}
                    {c.chip && <span className={`chip ${c.cc}`}>{c.chip}</span>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="cal" style={{ display: 'block' }}>
                {data.days
                  .filter((d) => d.date <= todayStr && (d.clockInAt || d.dayType !== 'WORKDAY'))
                  .reverse()
                  .map((d) => (
                    <div
                      key={d.date}
                      className="cell"
                      style={{ height: 'auto', flexDirection: 'row', gap: 16, padding: '10px 14px' }}
                    >
                      <span className="n" style={{ width: 70 }}>
                        {md(d.date)} ({WEEK[dow(d.date)]})
                      </span>
                      <span className="tm" style={{ marginTop: 0, alignSelf: 'center' }}>
                        {d.clockInAt
                          ? `${timeOf(d.clockInAt)} – ${d.clockOutAt ? timeOf(d.clockOutAt) : '퇴근 기록 없음'}`
                          : d.holidayName || '-'}
                      </span>
                    </div>
                  ))}
              </div>
            )}
            <div className="lg">
              <span>
                <i style={{ background: '#e03a3e' }} />
                지각
              </span>
              <span>
                <em style={{ background: '#e6eef9' }} />
                연차
              </span>
              <span>
                <em style={{ background: '#f2f4f6' }} />
                승인 대기
              </span>
            </div>
          </section>
          <div className="vl" />
          <aside className="rc">
            <div className="rh">
              <h4>오늘의 근무</h4>
              <span>
                {cm}월 {Number(todayStr.slice(8, 10))}일 {WEEK[dow(todayStr)]}요일
              </span>
            </div>
            <div className="clock">{clockLabel}</div>
            <div className="kv">
              출근 인정 시간<b>{limit}까지</b>
            </div>
            <div className="kv">
              {cm}월 근태 마감<b>{closeText}</b>
            </div>
            {canClock && !today.clockOutAt && (
              <a
                className="go"
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (busy) return;
                  if (today.clockInAt) onClockOut();
                  else act('in');
                }}
              >
                {today.clockInAt ? '퇴근하기' : '출근하기'}
              </a>
            )}
            {canDraft && (
              <Link className="lk" to={fixUrl()}>
                출퇴근 기록 정정 ›
              </Link>
            )}
            <div className="hr" />
            <div className="rh">
              <h4>내 연차</h4>
              <Link to="/leaves">
                자세히
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
            <div className="lvn">
              <b>
                {left ?? '-'}
                <small>일 남음</small>
              </b>
              <span>총 {granted}일</span>
            </div>
            <div className="bar">
              <i style={{ width: `${granted ? (usedDays / granted) * 100 : 0}%`, background: '#4f78b8' }} />
              <i style={{ width: `${granted ? (reservedDays / granted) * 100 : 0}%`, background: '#a9bfe3' }} />
            </div>
            <div className="lv">
              <span>
                <em style={{ background: '#4f78b8' }} />
                사용 완료
              </span>
              <b>{usedDays}일</b>
            </div>
            {reservedDays > 0 && (
              <div className="lv">
                <span>
                  <em style={{ background: '#a9bfe3' }} />
                  신청 중{pendingRange && ` · ${pendingRange}`}
                </span>
                <b>{reservedDays}일</b>
              </div>
            )}
            <div className="hr" style={{ margin: '14px 0 14px' }} />
            <div className="rh">
              <h4>최근 신청 내역</h4>
              <Link to="/approvals?box=mine">
                전체
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
            <div style={{ marginTop: '6px' }}>
              {requests.map((r) => (
                <Link className="rq" key={r.id} to={`/approvals/${r.id}`}>
                  <div className={r.title.length > 22 ? 'cut' : undefined}>
                    {r.title}
                    <small>{r.sub}</small>
                  </div>
                  {r.status === 'IN_PROGRESS' ? (
                    <span>
                      <i style={{ background: '#b0b8c1' }} />
                      {r.statusLabel}
                    </span>
                  ) : r.status === 'REJECTED' ? (
                    <span style={{ color: '#e03a3e' }}>
                      <i style={{ background: '#e03a3e' }} />
                      {r.statusLabel}
                    </span>
                  ) : (
                    <span className="plain">{r.statusLabel}</span>
                  )}
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </main>
      <Modal
        open={confirmEarly}
        onClose={() => setConfirmEarly(false)}
        title="지금 퇴근할까요?"
        description={`기준 퇴근 ${sched.endTime} 전입니다. 지금 퇴근하면 조퇴로 기록됩니다. 반차라면 휴가 신청을 먼저 해 주세요.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmEarly(false)}>
              취소
            </Button>
            <Button variant="danger" loading={busy === 'out'} onClick={() => act('out')}>
              그래도 퇴근
            </Button>
          </>
        }
      />
    </div>
  );
}
