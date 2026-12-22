import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { attendanceApi } from '@/api/attendance';
import { shiftMonth, thisMonth, monthLabel, timeOf } from '@/lib/attendance';
import { isMissing } from '@/lib/missing';
import { DtState } from '@/components/detail/Dt';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hm = (m) => `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`;
const won = (n) => `${n.toLocaleString('ko-KR')}원`;

/** 하루 기록 → 근무·연장·휴일·야간 분 (점심 1시간은 5시간 넘게 일한 날만 뺌) */
function workOf(day) {
  const a = timeOf(day.clockInAt);
  const b = timeOf(day.clockOutAt);
  if (!a || !b) return null;
  const gross = mins(b) - mins(a);
  const worked = Math.max(0, gross - (gross >= 300 ? 60 : 0));
  const holiday = day.dayType === 'HOLIDAY';
  return {
    worked,
    overtime: holiday ? 0 : Math.max(0, worked - 480),
    holiday: holiday ? worked : 0,
    night: Math.max(0, mins(b) - 22 * 60),
  };
}

/** 근무 시간·예상 수당 (P1 + 위 요약 카드) */
export default function AttendanceHoursPage() {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [missing, setMissing] = useState(false);
  const [pay, setPay] = useState(null);
  const [payMissing, setPayMissing] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setData(null);
    setError(false);
    attendanceApi
      .me(month)
      .then((r) => alive && setData(r))
      .catch((err) => alive && (isMissing(err) ? setMissing(true) : setError(true)));
    return () => {
      alive = false;
    };
  }, [month, tick]);

  const rows = useMemo(
    () =>
      (data?.days || [])
        .map((d) => ({ day: d, w: workOf(d) }))
        .filter((r) => r.w)
        .reverse(),
    [data],
  );
  const sum = useMemo(
    () =>
      rows.reduce(
        (s, r) => ({
          worked: s.worked + r.w.worked,
          overtime: s.overtime + r.w.overtime,
          holiday: s.holiday + r.w.holiday,
          night: s.night + r.w.night,
        }),
        { worked: 0, overtime: 0, holiday: 0, night: 0 },
      ),
    [rows],
  );

  useEffect(() => {
    if (!data) return undefined;
    let alive = true;
    setPay(null);
    setPayMissing(false);
    attendanceApi
      .payEstimate({
        month,
        overtimeHours: +(sum.overtime / 60).toFixed(1),
        holidayHours: +(sum.holiday / 60).toFixed(1),
        nightHours: +(sum.night / 60).toFixed(1),
      })
      .then((r) => alive && setPay(r))
      .catch((err) => alive && isMissing(err) && setPayMissing(true));
    return () => {
      alive = false;
    };
  }, [data, month, sum.overtime, sum.holiday, sum.night]);

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            근무 시간·예상 수당<span>{monthLabel(month)}</span>
          </h1>
          <div className="acts">
            <button type="button" className="b" onClick={() => setMonth(shiftMonth(month, -1))}>
              ‹ 지난달
            </button>
            <button type="button" className="b" onClick={() => setMonth(thisMonth())}>
              이번 달
            </button>
            <button
              type="button"
              className="b"
              disabled={month >= thisMonth()}
              onClick={() => setMonth(shiftMonth(month, 1))}
            >
              다음달 ›
            </button>
          </div>
        </div>

        <div className="kpi" style={{ '--n': 4 }}>
          <div>
            <span>총 근무 시간</span>
            <b>{data ? hm(sum.worked) : '–'}</b>
            <em>{data ? `${rows.length}일 출근` : ''}</em>
          </div>
          <div>
            <span>연장 근무</span>
            <b>{data ? hm(sum.overtime) : '–'}</b>
            <em>하루 8시간 넘은 시간</em>
          </div>
          <div>
            <span>휴일 근무</span>
            <b>{data ? hm(sum.holiday) : '–'}</b>
            <em>주말·공휴일에 일한 시간</em>
          </div>
          <div>
            <span>예상 수당</span>
            <b>{pay ? won(pay.total) : payMissing ? '준비 중' : '–'}</b>
            <em>{pay ? '연장·휴일·야간 가산 포함' : payMissing ? '준비 중인 기능이에요' : ''}</em>
          </div>
        </div>

        <div className="tabs" style={{ marginTop: 28 }}>
          <button type="button" className="on">
            날짜별 근무<em>{rows.length}</em>
          </button>
        </div>
        <div className="tbl" style={{ '--cols': '120px 90px 90px minmax(0,1fr) 120px 120px' }}>
          <div className="tr th">
            <span>날짜</span>
            <span>출근</span>
            <span>퇴근</span>
            <span />
            <span className="r">연장·휴일</span>
            <span className="r">근무 시간</span>
          </div>
          <DtState
            loading={!data && !error && !missing}
            error={error}
            missing={missing}
            onRetry={() => setTick((n) => n + 1)}
            empty={data && rows.length === 0}
            emptyText="이 달에는 퇴근까지 기록된 날이 없어요"
          >
            {rows.map(({ day, w }) => (
              <div key={day.date} className="tr">
                <span>
                  {day.date.slice(5, 7)}.{day.date.slice(8, 10)} ({WEEK[new Date(`${day.date}T00:00:00`).getDay()]})
                </span>
                <span>{timeOf(day.clockInAt)}</span>
                <span>{timeOf(day.clockOutAt)}</span>
                <span>
                  {day.dayType === 'HOLIDAY' && <em className="tag rd">휴일 근무</em>}
                  {day.inResult === 'LATE' && <em className="tag or">지각</em>}
                </span>
                <span className="r m">{w.overtime + w.holiday ? hm(w.overtime + w.holiday) : '–'}</span>
                <span className="r">
                  <b>{hm(w.worked)}</b>
                </span>
              </div>
            ))}
          </DtState>
        </div>
        {pay && <p className="hint">{pay.note}</p>}
        <p className="hint">
          잘못된 기록이 있으면 <Link to="/approvals/new?form=ATTENDANCE_FIX">출퇴근 정정</Link>을 신청하세요.
        </p>
      </main>
    </div>
  );
}
