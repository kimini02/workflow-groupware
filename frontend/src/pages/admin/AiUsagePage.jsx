import { useEffect, useState } from 'react';
import { aiUsageApi } from '@/api/adminRules';
import { isMissing } from '@/lib/missing';
import { DtSoon, DtState, SearchIcon } from '@/components/detail/Dt';
import '@/pages/design/detail.css';

const at = (iso) => `${iso.slice(5, 7)}.${iso.slice(8, 10)} ${iso.slice(11, 16)}`;

/** AI 사용량·실행 기록 (P1 + 숫자 카드 3개) */
export default function AiUsagePage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [missing, setMissing] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(false);
    aiUsageApi
      .usage({ q: q.trim() || undefined, status: status || undefined })
      .then((r) => alive && setData(r))
      .catch((err) => alive && (isMissing(err) ? setMissing(true) : setError(true)));
    return () => {
      alive = false;
    };
  }, [q, status, tick]);

  if (missing)
    return (
      <div className="pg-Dt pg-root">
        <main className="main">
          <DtSoon />
        </main>
      </div>
    );

  const cards = data?.cards;
  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            AI 사용량<span>{data ? `${Number(data.month.slice(5, 7))}월` : ''}</span>
          </h1>
          <div className="acts">
            <label className="sch">
              <SearchIcon />
              <input placeholder="질문, 사용한 사람으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
        </div>
        <div className="kpi" style={{ '--n': 3, marginTop: 20 }}>
          <div>
            <small>이번 달 질문</small>
            <b>{cards ? `${cards.questions.toLocaleString('ko-KR')}건` : '-'}</b>
          </div>
          <div>
            <small>사용한 직원</small>
            <b>{cards ? `${cards.users}명` : '-'}</b>
          </div>
          <div>
            <small>답하지 못한 비율</small>
            <b>{cards ? `${cards.failRate}%` : '-'}</b>
          </div>
        </div>
        <div className="tabs">
          {[
            ['', '전체'],
            ['OK', '답했어요'],
            ['FAIL', '답하지 못했어요'],
          ].map(([value, text]) => (
            <button key={value} type="button" className={status === value ? 'on' : ''} onClick={() => setStatus(value)}>
              {text}
            </button>
          ))}
        </div>
        <div className="tbl" style={{ '--cols': '110px 110px minmax(0,1fr) 90px 80px' }}>
          <div className="tr th">
            <span>시각</span>
            <span>사용한 사람</span>
            <span>질문</span>
            <span>걸린 시간</span>
            <span className="r">결과</span>
          </div>
          <DtState
            loading={!data && !error}
            error={error}
            onRetry={() => setTick((n) => n + 1)}
            empty={data && data.rows.length === 0}
            emptyText={q || status ? '조건에 맞는 기록이 없어요' : '아직 기록이 없어요'}
          >
            {(data?.rows || []).map((r) => (
              <div key={r.id} className="tr">
                <span className="m">{at(r.at)}</span>
                <span>{r.name}</span>
                <span className="ell">{r.question}</span>
                <span className="m">{r.seconds}초</span>
                <span className="r">
                  <em className={`tag ${r.result === 'OK' ? 'gn' : 'rd'}`}>{r.result === 'OK' ? '답함' : '실패'}</em>
                </span>
              </div>
            ))}
          </DtState>
        </div>
      </main>
    </div>
  );
}
