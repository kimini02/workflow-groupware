import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { edocApi } from '@/api/edoc';
import { isMissing } from '@/lib/missing';
import { DtSoon, DtState } from '@/components/detail/Dt';
import '@/pages/design/detail.css';

const ymd = (d) => d.replaceAll('-', '.');

/** 인사 문서 양식 (P2): 왼쪽 양식 목록, 오른쪽에 고른 양식의 칸과 미리보기 */
export default function EdocTemplatesPage() {
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(false);
  const [missing, setMissing] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(false);
    edocApi
      .templates({ q: q.trim() || undefined })
      .then((r) => {
        if (!alive) return;
        setList(r);
        setSel((cur) => (r.some((t) => t.id === cur) ? cur : (r[0]?.id ?? null)));
      })
      .catch((err) => alive && (isMissing(err) ? setMissing(true) : setError(true)));
    return () => {
      alive = false;
    };
  }, [q, tick]);

  useEffect(() => {
    if (!sel) {
      setDetail(null);
      return undefined;
    }
    let alive = true;
    edocApi
      .template(sel)
      .then((r) => alive && setDetail(r))
      .catch(() => alive && setDetail(null));
    return () => {
      alive = false;
    };
  }, [sel]);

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
            문서 양식<span>{list ? `${list.length}개` : ''}</span>
          </h1>
          <div className="acts">
            <label className="sch">
              <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
                <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M20 20l-3.5-3.5" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
              <input placeholder="양식 이름으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
        </div>
        <div className="p2">
          <div className="tbl" style={{ '--cols': 'minmax(0,1fr) 70px 80px 100px' }}>
            <div className="tr th">
              <span>양식</span>
              <span>쪽수</span>
              <span>보낸 횟수</span>
              <span className="r">고친 날</span>
            </div>
            <DtState
              loading={!list && !error}
              error={error}
              onRetry={() => setTick((n) => n + 1)}
              empty={list && list.length === 0}
              emptyText={q ? '조건에 맞는 양식이 없어요' : '등록된 양식이 없어요'}
            >
              {(list || []).map((t) => (
                <div
                  key={t.id}
                  className={`tr hv${t.id === sel ? ' on' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSel(t.id)}
                  onKeyDown={(e) => e.key === 'Enter' && setSel(t.id)}
                >
                  <span className="ell">
                    <b>{t.name}</b>
                    <small>{t.desc}</small>
                  </span>
                  <span className="m">{t.pages}쪽</span>
                  <span className="m">{t.usedCount}번</span>
                  <span className="r m">{ymd(t.updatedAt).slice(2)}</span>
                </div>
              ))}
            </DtState>
          </div>
          <aside className="dp">
            {detail ? (
              <>
                <h2>{detail.name}</h2>
                <p className="sb">
                  {detail.pages}쪽 · 지금까지 {detail.usedCount}번 보냈어요
                </p>
                <h3 className="h3b" style={{ margin: '0 0 8px' }}>
                  채워지는 칸 {detail.fields.length}
                </h3>
                <div className="chips">
                  {detail.fields.map((f) => (
                    <span key={f} className="chip">
                      {f}
                    </span>
                  ))}
                </div>
                {detail.note && <p className="hint">{detail.note}</p>}
                <div className="ft">
                  <Link className="b p" to="/edocs/send">
                    이 양식으로 보내기
                  </Link>
                </div>
              </>
            ) : (
              <p className="hint">왼쪽에서 양식을 고르면 자세한 내용이 보여요.</p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
