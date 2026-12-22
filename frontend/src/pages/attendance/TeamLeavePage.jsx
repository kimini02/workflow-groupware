import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { scheduleApi } from '@/api/calendar';
import { shiftMonth, thisMonth, monthLabel, todayLocal } from '@/lib/attendance';
import { isMissing } from '@/lib/missing';
import { DtState } from '@/components/detail/Dt';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const LEAVE_RE = /연차|반차|병가|경조|휴가/;
const pad = (n) => String(n).padStart(2, '0');

/** 팀 휴가 일정 (P6): 우리 팀 승인 휴가를 날짜 칸에 사람 이름 막대로 */
export default function TeamLeavePage() {
  const navigate = useNavigate();
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [missing, setMissing] = useState(false);
  const [tick, setTick] = useState(0);
  const today = todayLocal();

  const cells = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const start = new Date(y, m - 1, 1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      return { iso: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, d, out: d.getMonth() !== m - 1 };
    });
  }, [month]);

  useEffect(() => {
    let alive = true;
    setData(null);
    setError(false);
    scheduleApi
      .list(cells[0].iso, cells[41].iso)
      .then((r) => alive && setData(r))
      .catch((err) => alive && (isMissing(err) ? setMissing(true) : setError(true)));
    return () => {
      alive = false;
    };
  }, [cells, tick]);

  const leaves = useMemo(
    () => (data?.items || []).filter((x) => x.documentId || (x.kind === 'team' && LEAVE_RE.test(x.title))),
    [data],
  );
  const holidays = useMemo(
    () => new Map((data?.items || []).filter((x) => x.kind === 'holiday').map((x) => [x.start, x.title])),
    [data],
  );
  const monthLeaves = leaves.filter((x) => x.end >= `${month}-01` && x.start <= `${month}-31`);

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            팀 휴가 일정<span>{data?.teamName || ''}</span>
          </h1>
          <div className="acts">
            <button type="button" className="b" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="지난달">
              ‹
            </button>
            <b style={{ fontSize: 15, minWidth: 96, textAlign: 'center' }}>{monthLabel(month)}</b>
            <button type="button" className="b" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="다음달">
              ›
            </button>
            <button type="button" className="b" onClick={() => setMonth(thisMonth())}>
              오늘
            </button>
          </div>
        </div>

        <DtState
          loading={!data && !error && !missing}
          error={error}
          missing={missing}
          onRetry={() => setTick((n) => n + 1)}
        >
          <div className="cal">
            {WEEK.map((w, i) => (
              <div key={w} className={`w${i === 0 ? ' su' : i === 6 ? ' sa' : ''}`}>
                {w}
              </div>
            ))}
            {cells.map(({ iso, d, out }) => {
              const here = leaves.filter((x) => x.start <= iso && x.end >= iso);
              const hol = holidays.get(iso);
              const cls = [
                'cell',
                d.getDay() === 0 && 'sun',
                d.getDay() === 6 && 'sat',
                hol && 'hol',
                out && 'gh',
                iso === today && 'today',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <div key={iso} className={cls}>
                  <span className="n">{d.getDate()}</span>
                  {hol && !out && <span className="hn">{hol}</span>}
                  {here.slice(0, 3).map((x) => (
                    <a
                      key={`${x.id}-${iso}`}
                      className={`bar${x.status === '승인 대기' ? ' wt' : x.title.startsWith('내') ? ' me' : ''}`}
                      href={x.documentId ? `/approvals/${x.documentId}` : '#'}
                      onClick={(e) => {
                        e.preventDefault();
                        if (x.documentId) navigate(`/approvals/${x.documentId}`);
                      }}
                    >
                      {x.title}
                    </a>
                  ))}
                  {here.length > 3 && (
                    <span className="hn" style={{ color: '#6b7684' }}>
                      +{here.length - 3}명
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="lg">
            <span>
              <i style={{ background: '#2456a0' }} />내 휴가
            </span>
            <span>
              <i style={{ background: '#e6eef9' }} />
              팀원 휴가
            </span>
            <span>
              <i style={{ background: '#f2f4f6' }} />
              승인 대기
            </span>
          </div>
          {monthLeaves.length === 0 && <p className="hint">이 달에 잡힌 팀 휴가가 없어요.</p>}
        </DtState>
      </main>
    </div>
  );
}
