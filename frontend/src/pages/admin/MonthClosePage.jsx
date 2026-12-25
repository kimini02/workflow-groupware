import { useCallback, useEffect, useState } from 'react';
import { attendanceApi } from '@/api/attendance';
import { getErrorMessage } from '@/lib/errors';
import { confirm } from '@/lib/confirm';
import { isMissing } from '@/lib/missing';
import { toast } from '@/lib/toast';
import { DtSoon, DtState } from '@/components/detail/Dt';
import '@/pages/design/detail.css';

const monthOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const shift = (month, delta) => {
  const d = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + delta, 1);
  return monthOf(d);
};
const label = (month) => `${month.slice(0, 4)}년 ${Number(month.slice(5, 7))}월`;
const at = (iso) => `${iso.slice(0, 4)}.${iso.slice(5, 7)}.${iso.slice(8, 10)} ${iso.slice(11, 16)}`;

/** 월 마감 (P1 + 단계 표시): 출퇴근 정정 → 연장근무 인정 → 마감. 마감 규칙은 회사 설정의 '근태 마감' 탭에서 정합니다. */
export default function MonthClosePage() {
  // 시연 시계(2026-12-07) 기준 지난달을 처음에 보여 준다
  const [month, setMonth] = useState(() => shift(monthOf(new Date()), -1));
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    setData(null);
    try {
      setData(await attendanceApi.closeStatus(month));
    } catch (err) {
      if (isMissing(err)) setMissing(true);
      else setError(true);
    }
  }, [month]);
  useEffect(() => {
    load();
  }, [load]);

  if (missing)
    return (
      <div className="pg-Dt pg-root">
        <main className="main">
          <DtSoon />
        </main>
      </div>
    );

  const closed = data?.status === 'CLOSED';
  const step = data ? (closed ? 3 : data.steps[0].done ? (data.steps[1].done ? 3 : 2) : 1) : 1;
  const ready = data && !closed && data.steps[0].done && data.steps[1].done;
  const resolve = async (row) => {
    setBusy(true);
    try {
      await attendanceApi.closeResolve(month, row.userId);
      await load();
      toast(`${row.name}님의 남은 건을 처리했어요`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const close = async () => {
    const ok = await confirm({
      title: `${label(month)} 근태를 마감할까요?`,
      description: '마감하면 이 달의 기록은 바꿀 수 없어요.',
      confirmText: '마감',
    });
    if (!ok) return;
    setBusy(true);
    try {
      await attendanceApi.closeMonth(month);
      await load();
      toast(`${label(month)} 근태를 마감했어요`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const items = data
    ? [
        ['1', '출퇴근 정정', data.steps[0]],
        ['2', '연장근무 인정', data.steps[1]],
        ['3', '마감', data.steps[2]],
      ]
    : [];

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            월 마감<span>{label(month)}</span>
          </h1>
          <div className="acts">
            <button type="button" className="b" onClick={() => setMonth((m) => shift(m, -1))}>
              ‹ 이전 달
            </button>
            <button
              type="button"
              className="b"
              onClick={() => setMonth((m) => shift(m, 1))}
              disabled={month >= monthOf(new Date())}
            >
              다음 달 ›
            </button>
            <button
              type="button"
              className={`b p${ready && !busy ? '' : ' off'}`}
              disabled={!ready || busy}
              onClick={close}
            >
              {closed ? '마감 완료' : '마감하기'}
            </button>
          </div>
        </div>
        {data && (
          <div className="steps" aria-label="마감 단계">
            {items.map(([n, text, s], i) => (
              <span key={n} style={{ display: 'contents' }}>
                {i > 0 && <span className="ln" />}
                <span className={`sp${s.done ? ' dn' : Number(n) === step ? ' on' : ''}`}>
                  <i>{s.done ? '✓' : n}</i>
                  {text}
                  {!s.done && s.count > 0 && <small>{s.count}건 남음</small>}
                </span>
              </span>
            ))}
          </div>
        )}
        <p className="hint" style={{ margin: '4px 0 0' }}>
          {closed && data?.closedAt
            ? `${at(data.closedAt)}에 마감했어요.`
            : data
              ? `매월 ${data.closeDay}일까지 지난달 근태를 마감합니다. 마감 규칙은 회사 설정의 '근태 마감' 탭에서 바꿀 수 있어요.`
              : ''}
        </p>
        <div className="tbl" style={{ '--cols': 'minmax(0,1fr) 150px 110px 110px 110px' }}>
          <div className="tr th">
            <span>이름</span>
            <span>부서</span>
            <span>정정 남음</span>
            <span>연장 인정 남음</span>
            <span className="r">상태</span>
          </div>
          <DtState
            loading={!data && !error}
            error={error}
            onRetry={load}
            empty={data && data.rows.length === 0}
            emptyText="이 달에 확인할 사람이 없어요"
          >
            {(data?.rows || []).map((r) => (
              <div key={r.userId} className="tr">
                <span className="ell">
                  <b>{r.name}</b>
                </span>
                <span className="m">{r.dept}</span>
                <span className={r.pendingFix ? 'st no' : 'st wt'}>{r.pendingFix ? `${r.pendingFix}건` : '-'}</span>
                <span className={r.pendingOvertime ? 'st no' : 'st wt'}>
                  {r.pendingOvertime ? `${r.pendingOvertime}건` : '-'}
                </span>
                <span className="r">
                  {r.status === 'OK' ? (
                    <em className="tag gn">{closed ? '마감' : '확인 끝'}</em>
                  ) : (
                    <button type="button" className="b s" disabled={busy} onClick={() => resolve(r)}>
                      처리 완료
                    </button>
                  )}
                </span>
              </div>
            ))}
          </DtState>
        </div>
      </main>
    </div>
  );
}
