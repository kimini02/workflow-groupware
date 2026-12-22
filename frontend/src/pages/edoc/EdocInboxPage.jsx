import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { edocApi } from '@/api/edoc';
import { isMissing } from '@/lib/missing';
import { DtSoon, DtState, DtPager } from '@/components/detail/Dt';
import '@/pages/design/detail.css';

const md = (d) => (d ? `${d.slice(5, 7)}.${d.slice(8, 10)}` : '');
const left = (n) => (n == null ? '' : n < 0 ? `${-n}일 지남` : n === 0 ? '오늘 마감' : `${n}일 남음`);
const PAGE = 10;

/** 받은 문서 (⑦-11 표에서 '받는 사람'을 빼고 '내 상태'를 더한 목록). 서명할 문서 · 받은 문서 전체 */
export default function EdocInboxPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const all = params.get('all') === '1';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [list, setList] = useState(null);
  const [error, setError] = useState(false);
  const [missing, setMissing] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(false);
    edocApi
      .inbox()
      .then((r) => alive && setList(r))
      .catch((err) => alive && (isMissing(err) ? setMissing(true) : setError(true)));
    return () => {
      alive = false;
    };
  }, [tick]);
  useEffect(() => setPage(0), [all, q]);

  const pending = useMemo(() => (list || []).filter((d) => d.status === 'PENDING'), [list]);
  const pool = all ? list || [] : pending;
  const rows = pool.filter((d) => !q.trim() || d.title.includes(q.trim()));
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const setTab = (next) => setParams(next ? { all: '1' } : {});

  if (missing)
    return (
      <div className="pg-Dt pg-root">
        <main className="main">
          <DtSoon />
        </main>
      </div>
    );

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            받은 문서<span>{list ? `${(list || []).length}건` : ''}</span>
          </h1>
          <div className="acts">
            <label className="sch">
              <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
                <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M20 20l-3.5-3.5" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
              <input placeholder="문서 이름으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
        </div>
        <div className="tabs">
          <button type="button" className={!all ? 'on' : ''} onClick={() => setTab(false)}>
            서명할 문서 <em>{list ? pending.length : ''}</em>
          </button>
          <button type="button" className={all ? 'on' : ''} onClick={() => setTab(true)}>
            받은 문서 전체 <em>{list ? list.length : ''}</em>
          </button>
        </div>
        <div className="tbl" style={{ '--cols': 'minmax(0,1fr) 160px 90px 150px 90px' }}>
          <div className="tr th">
            <span>문서</span>
            <span>보낸 사람</span>
            <span>받은 날</span>
            <span>마감</span>
            <span className="r">내 상태</span>
          </div>
          <DtState
            loading={!list && !error}
            error={error}
            onRetry={() => setTick((n) => n + 1)}
            empty={list && rows.length === 0}
            emptyText={q ? '조건에 맞는 문서가 없어요' : all ? '받은 문서가 없어요' : '서명할 문서가 없어요'}
          >
            {shown.map((d) => (
              <div
                key={d.id}
                className="tr hv"
                role="link"
                tabIndex={0}
                onClick={() => navigate(`/edocs/${d.id}/sign`)}
                onKeyDown={(e) => e.key === 'Enter' && navigate(`/edocs/${d.id}/sign`)}
              >
                <span className="ell">
                  <b>{d.title}</b>
                </span>
                <span className="m">{d.from}</span>
                <span className="m">{md(d.sentDate)}</span>
                <span className="m">
                  {md(d.due)}
                  {d.status === 'PENDING' && (
                    <small style={{ display: 'inline', marginLeft: 6, color: d.daysLeft < 0 ? '#e03a3e' : '#8b95a1' }}>
                      {left(d.daysLeft)}
                    </small>
                  )}
                </span>
                <span className="r">
                  <em className={`tag ${d.status === 'SIGNED' ? 'gn' : 'bl'}`}>
                    {d.status === 'SIGNED' ? '서명 완료' : '서명 전'}
                  </em>
                </span>
              </div>
            ))}
          </DtState>
        </div>
        {rows.length > PAGE && (
          <DtPager
            page={page}
            pages={Math.ceil(rows.length / PAGE)}
            total={rows.length}
            from={page * PAGE + 1}
            to={page * PAGE + shown.length}
            onPage={setPage}
          />
        )}
      </main>
    </div>
  );
}
