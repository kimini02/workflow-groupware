import { useEffect, useState } from 'react';
import { edocApi } from '@/api/edoc';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import '@/pages/design/ToneDocArchive.css';

const stop = (e) => e.preventDefault();
const fmt = (iso) => `${iso.slice(0, 4)}.${iso.slice(5, 7)}.${iso.slice(8, 10)} ${iso.slice(11, 16)}`;
const SIZE = 8;

/** 눌렀을 때 브라우저 선택창을 쓰는 칸 (겉모양은 시안 그대로) */
function Drop({ label, value, onChange, children }) {
  return (
    <span className="dd" style={{ position: 'relative' }}>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ position: 'absolute', inset: 0, width: '100%', opacity: 0, cursor: 'pointer' }}
      >
        {children}
      </select>
    </span>
  );
}

/** 완료 문서 보관 (시안 ⑦-11d): 문서·부서·이름으로 찾고, 한 사람의 서명 기록과 PDF를 확인 */
export default function EdocArchivePage() {
  const [docId, setDocId] = useState('');
  const [dept, setDept] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [selId, setSelId] = useState(null);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    let alive = true;
    edocApi
      .archive({ docId: docId || undefined, dept: dept || undefined, q: q.trim() || undefined, page, size: SIZE })
      .then((r) => {
        if (!alive) return;
        setData(r);
        setFailed('');
        setSelId((cur) => (r.rows.some((x) => x.id === cur) ? cur : r.rows[0]?.id ?? null));
      })
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404 && !err?.response?.data?.code) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [docId, dept, q, page]);

  useEffect(() => {
    if (!selId) return undefined;
    let alive = true;
    edocApi
      .archiveDetail(selId)
      .then((r) => alive && setDetail(r))
      .catch(() => alive && setDetail(null));
    return () => {
      alive = false;
    };
  }, [selId]);

  if (missing)
    return (
      <div className="pg-ToneDocArchive pg-root">
        <main className="main">
          <ComingSoon name="완료 문서 보관" />
        </main>
      </div>
    );
  if (failed) return <EmptyState title={failed} />;
  if (!data) return <PageLoader />;

  const doc = data.docs.find((d) => String(d.id) === String(docId)) || data.docs[0];
  const row = data.rows.find((x) => x.id === selId);
  const first = Math.min(Math.max(0, page - 1), Math.max(0, data.page.totalPages - 3));
  const nums = Array.from({ length: Math.min(3, data.page.totalPages) }, (_, i) => first + i);
  const go = (fn) => {
    setPage(fn);
  };
  const download = (e, what) => {
    stop(e);
    toast.success(`${what} 파일을 받았어요. (목업)`);
  };

  return (
    <div className="pg-ToneDocArchive pg-root">
      <main className="main">
        <div className="hh">
          <h1>완료 문서 보관</h1>
          <span>서명이 끝난 문서는 잠겨서 고칠 수 없어요</span>
        </div>
        <div className="flt">
          <Drop
            label={
              <>
                {doc.title} <small>{doc.count}건</small>
              </>
            }
            value={String(doc.id)}
            onChange={(v) => {
              setDocId(v);
              setPage(0);
            }}
          >
            {data.docs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.count}건)
              </option>
            ))}
          </Drop>
          <Drop
            label={dept || '부서 전체'}
            value={dept}
            onChange={(v) => {
              setDept(v);
              setPage(0);
            }}
          >
            <option value="">부서 전체</option>
            {data.depts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Drop>
          <input
            className="sr"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="직원 이름 검색"
            aria-label="직원 이름 검색"
          />
        </div>
        <div className="cols">
          <div>
            <div className="r th">
              <span>직원</span>
              <span>서명 완료</span>
              <span style={{ textAlign: 'right' }}>PDF</span>
            </div>
            {!data.rows.length && <p style={{ padding: '40px 0', textAlign: 'center', color: '#8b95a1' }}>찾는 직원이 없어요.</p>}
            {data.rows.map((r) => (
              <div className={`r${r.id === selId ? ' on' : ''}`} key={r.id} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setSelId(r.id)}>
                <div>
                  <b>{r.name}</b>
                  <small>{r.dept}</small>
                </div>
                <span className="d">{fmt(r.signedAt)}</span>
                <a className="v" href="#" onClick={(e) => download(e, `${r.name} 서명 PDF`)}>
                  받기
                </a>
              </div>
            ))}
            <div className="cnt">
              <span>
                {data.total}건 · {data.retainUntil}까지 보관해요
              </span>
              <div className="pages">
                {nums.map((n) => (
                  <span key={n} className={n === page ? 'on' : ''} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => go(n)}>
                    {n + 1}
                  </span>
                ))}
                <span role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => go((p) => Math.min(data.page.totalPages - 1, p + 1))}>
                  ›
                </span>
              </div>
            </div>
          </div>
          {detail && row && (
            <aside className="dp">
              <div className="dh">
                <small>{detail.docTitle}</small>
                <h3>
                  {detail.name} · {detail.dept}
                </h3>
              </div>
              <div className="pdf">
                <div className="th2">
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <b></b>
                </div>
                <div className="pf">
                  <b>서명 완료 PDF</b>
                  <span className="ok">✓ 서명 뒤 바뀌지 않았어요</span>
                </div>
                <div className="pa">
                  <a href="#" onClick={(e) => download(e, '서명 PDF')}>
                    PDF 받기
                  </a>
                  <a className="g" href="#" onClick={(e) => download(e, '원본 HWP')}>
                    원본 HWP
                  </a>
                </div>
              </div>
              <div className="lh">
                <h4>서명 기록</h4>
              </div>
              <ul className="tl2">
                {detail.log.map((l, i) => (
                  <li key={i} className={l.key ? 'k' : ''}>
                    <time>{l.at}</time>
                    <div>
                      {l.key ? <b>{l.text}</b> : l.text}
                      {l.sub && <small>{l.sub}</small>}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="lh">
                <h4>서명 뒤에 본 사람</h4>
              </div>
              <ul className="tl2">
                {detail.viewers.map((v, i) => (
                  <li key={i}>
                    <time>{v.at}</time>
                    <div>{v.text}</div>
                  </li>
                ))}
              </ul>
              <div className="ft">
                <a className="b" href="#" onClick={(e) => download(e, '기록 PDF')}>
                  기록 PDF로 받기
                </a>
                <a href="#" onClick={stop}>
                  확인값·접속 기록 보기 ›
                </a>
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
