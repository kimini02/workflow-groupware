import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { edocApi } from '@/api/edoc';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import '@/pages/design/ToneDocSent.css';

const TABS = [
  ['ACTIVE', '진행 중'],
  ['SCHEDULED', '예약'],
  ['DONE', '완료'],
  ['RECALLED', '회수'],
];
const md = (d) => (d ? `${d.slice(5, 7)}/${d.slice(8, 10)}` : '');
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const at = (iso) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}(${WD[d.getDay()]}) ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const left = (n) => (n == null ? '' : n < 0 ? `${-n}일 지남` : n === 0 ? '오늘 마감' : `${n}일 남음`);

/** 보낸 문서 (시안 ⑦-11): 진행 상태 탭 · 문서별 서명 현황 · 오른쪽에 안 한 사람과 다시 알림 */
export default function EdocSentPage() {
  const [status, setStatus] = useState('ACTIVE');
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [selId, setSelId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [allUnsigned, setAllUnsigned] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    return edocApi
      .sent({ status, q: q.trim() || undefined })
      .then((r) => {
        setData(r);
        setFailed('');
        setSelId((cur) => (r.items.some((i) => i.id === cur) ? cur : (status !== 'SCHEDULED' ? r.items[0]?.id : null) ?? null));
      })
      .catch((err) => {
        if (err?.response?.status === 404) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
  }, [status, q]);
  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selId) {
      setDetail(null);
      return undefined;
    }
    let alive = true;
    setAllUnsigned(false);
    edocApi
      .sentDetail(selId)
      .then((r) => alive && setDetail(r))
      .catch(() => alive && setDetail(null));
    return () => {
      alive = false;
    };
  }, [selId, data]);

  if (missing)
    return (
      <div className="pg-ToneDocSent pg-root">
        <main className="main">
          <ComingSoon name="전자문서" />
        </main>
      </div>
    );

  const remind = async () => {
    setBusy(true);
    try {
      const r = await edocApi.remind(detail.id);
      toast.success(`${r.count}명에게 다시 알렸어요.`);
      setSelId((v) => v);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const recall = async () => {
    if (!window.confirm('이 문서를 보낸 걸 취소(회수)할까요? 받은 사람은 더 이상 서명할 수 없어요.')) return;
    try {
      await edocApi.recall(detail.id);
      toast.success('회수했어요.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const counts = data?.counts || {};
  const pct = detail ? Math.round((detail.signed / Math.max(1, detail.total)) * 100) : 0;
  const shown = detail ? (allUnsigned ? detail.unsigned : detail.unsigned.slice(0, 5)) : [];

  return (
    <div className="pg-ToneDocSent pg-root">
      <main className="main">
        <div className="hd8">
          <h1>보낸 문서</h1>
          <div className="seg8">
            {TABS.map(([key, label]) => (
              <span key={key} className={key === status ? 'on' : ''} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setStatus(key)}>
                {label} <b>{counts[key] ?? ''}</b>
              </span>
            ))}
          </div>
          <input className="sr8" value={q} onChange={(e) => setQ(e.target.value)} placeholder="문서 이름 검색" aria-label="문서 이름 검색" />
        </div>
        <div className="cols8">
          <section>
            <div className="r8 th8">
              <span>문서</span>
              <span>보낸 날</span>
              <span>마감</span>
              <span>서명</span>
              <span>남은 사람</span>
            </div>
            {!data && !failed && <PageLoader />}
            {failed && <p style={{ padding: 24, color: '#8b95a1' }}>{failed}</p>}
            {data && !data.items.length && <p style={{ padding: '40px 0', textAlign: 'center', color: '#8b95a1' }}>보낸 문서가 없어요.</p>}
            {data?.items
              .filter(() => status !== 'SCHEDULED')
              .map((d) => (
                <div key={d.id} className={`r8${d.id === selId ? ' on' : ''}`} onClick={() => setSelId(d.id)} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
                  <div>
                    <b>{d.title}</b>
                    <small>{d.sub}</small>
                  </div>
                  <span>{md(d.sentDate)}</span>
                  <span>
                    {md(d.due)}
                    {status === 'ACTIVE' && <em className={d.daysLeft < 0 ? 'late' : ''}>{left(d.daysLeft)}</em>}
                  </span>
                  <div className="pg8">
                    <div className="bar8">
                      <i style={{ width: `${Math.round((d.signed / Math.max(1, d.total)) * 100)}%` }} />
                    </div>
                    <span>
                      <b>{d.signed}</b> / {d.total}
                    </span>
                  </div>
                  <span className="ms8">{d.remaining}명</span>
                </div>
              ))}
            {data?.items
              .filter(() => status === 'SCHEDULED')
              .map((d) => (
                <div key={d.id} className="rs8">
                  <span className="kd8">예약</span>
                  <b>{d.title}</b>
                  <span>
                    {d.sub} · {at(d.scheduledAt)}에 보내요
                  </span>
                  <Link to="/edocs/send">예약 바꾸기</Link>
                </div>
              ))}
            {status === 'ACTIVE' && data?.counts.SCHEDULED > 0 && (
              <ScheduledStrip />
            )}
          </section>
          {detail && status !== 'SCHEDULED' && (
            <aside className="dp8">
              <div className="dh8">
                <small>
                  {md(detail.sentDate)} 보냄 · 마감 {md(detail.due)}
                </small>
                <h3>{detail.title}</h3>
              </div>
              <div className="big8">
                <b>{detail.signed}</b>
                <span>/ {detail.total}명 서명</span>
              </div>
              <div className="bar8 lg">
                <i style={{ width: `${pct}%` }} />
              </div>
              <div className="sm8">
                <span>
                  안 읽음 <b>{detail.unread}</b>
                </span>
                <span>
                  읽고 서명 전 <b>{detail.readNotSigned}</b>
                </span>
                <span>
                  서명 완료 <b>{detail.signed}</b>
                </span>
              </div>
              <div className="lh8">
                <h4>아직 서명 안 한 사람 {detail.unsigned.length}</h4>
                {detail.unsigned.length > 5 && (
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setAllUnsigned((v) => !v);
                    }}
                  >
                    {allUnsigned ? '접기' : '전체 보기'}
                  </a>
                )}
              </div>
              {shown.map((p, i) => (
                <div className="p8" key={`${p.name}-${i}`}>
                  <b>{p.name}</b>
                  <span>{p.dept}</span>
                  <em className={p.readAt ? 'rd' : 'nr'}>{p.readAt ? `읽음 · ${p.readAt}` : '안 읽음'}</em>
                </div>
              ))}
              {!allUnsigned && detail.unsigned.length > 5 && <div className="more8">{detail.unsigned.length - 5}명 더</div>}
              {detail.unsigned.length > 0 && status === 'ACTIVE' && (
                <>
                  <a
                    className="ra8"
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (!busy) remind();
                    }}
                  >
                    {detail.unsigned.length}명에게 다시 알림
                  </a>
                  <p className="rn8">
                    {detail.lastRemind ? `마지막 알림 ${detail.lastRemind} · ` : ''}마감 하루 전에는 자동으로 한 번 더 보내요
                  </p>
                </>
              )}
              <div className="dl8">
                <Link to="/edocs/send/preview">문서 미리보기</Link>
                {status === 'ACTIVE' && (
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      recall();
                    }}
                  >
                    보내기 취소(회수)
                  </a>
                )}
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}

/** 진행 중 탭 아래에 예약 한 건 안내 줄 */
function ScheduledStrip() {
  const [item, setItem] = useState(null);
  useEffect(() => {
    let alive = true;
    edocApi
      .sent({ status: 'SCHEDULED' })
      .then((r) => alive && setItem(r.items[0] || null))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (!item) return null;
  return (
    <div className="rs8">
      <span className="kd8">예약</span>
      <b>{item.title}</b>
      <span>
        {item.sub} · {at(item.scheduledAt)}에 보내요
      </span>
      <Link to="/edocs/send">
        예약 바꾸기
      </Link>
    </div>
  );
}
