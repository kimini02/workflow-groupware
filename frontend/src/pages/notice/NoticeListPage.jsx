import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { noticeApi } from '@/api/notice';
import { getErrorMessage } from '@/lib/errors';
import { PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import '@/pages/design/ToneNotice.css';

const TABS = ['전체', '인사', '총무', 'IT', '일반'];
const SIZE = 10;
const CLIP =
  'M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7';
const dot = (iso) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;

/** 공지사항 목록 (시안 ⑦-5): 분류 탭 · 검색 · 10건씩 쪽 나누기 */
export default function NoticeListPage() {
  const [params, setParams] = useSearchParams();
  const category = TABS.includes(params.get('category')) ? params.get('category') : '전체';
  const q = params.get('q') || '';
  const pageNo = Math.max(0, Number(params.get('page')) || 0);
  const [input, setInput] = useState(q);
  const [data, setData] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');

  useEffect(() => setInput(q), [q]);
  useEffect(() => {
    let alive = true;
    setFailed('');
    noticeApi
      .list({ category: category === '전체' ? undefined : category, q: q || undefined, page: pageNo, size: SIZE })
      .then((r) => alive && setData(r))
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [category, q, pageNo]);

  const go = (next) => {
    const merged = { category, q, page: pageNo, ...next };
    const out = {};
    if (merged.category !== '전체') out.category = merged.category;
    if (merged.q) out.q = merged.q;
    if (merged.page) out.page = String(merged.page);
    setParams(out);
  };

  if (missing)
    return (
      <div className="pg-ToneNotice pg-root">
        <main className="main">
          <ComingSoon name="공지사항" />
        </main>
      </div>
    );

  const rows = data?.content || [];
  const info = data?.page;
  const total = info?.totalElements ?? 0;
  const pages = info?.totalPages ?? 1;
  const from = total ? pageNo * SIZE + 1 : 0;
  const to = pageNo * SIZE + rows.length;
  // 쪽 번호는 현재 쪽 둘레 5개
  const start = Math.max(0, Math.min(pageNo - 2, pages - 5));
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);

  return (
    <div className="pg-ToneNotice pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            공지사항<span>{info ? `${total}건` : ''}</span>
          </h1>
          <form
            className="sch"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              go({ q: input.trim(), page: 0 });
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="제목, 내용, 작성자로 찾기"
              aria-label="공지 검색"
            />
          </form>
        </div>
        <div className="tabs">
          {TABS.map((t) => (
            <span
              key={t}
              className={t === category ? 'on' : ''}
              role="button"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={() => go({ category: t, page: 0 })}
              onKeyDown={(e) => e.key === 'Enter' && go({ category: t, page: 0 })}
            >
              {t}
            </span>
          ))}
        </div>
        <div className="tb">
          <div className="tr th">
            <span>구분</span>
            <span>제목</span>
            <span>작성</span>
            <span>날짜</span>
            <span className="c">조회</span>
          </div>
          {!data && !failed && <PageLoader />}
          {failed && <p style={{ padding: 24, color: '#8b95a1' }}>{failed}</p>}
          {data && !rows.length && (
            <p style={{ padding: '40px 0', textAlign: 'center', color: '#8b95a1' }}>
              {q ? `‘${q}’에 맞는 글이 없어요.` : '글이 없어요.'}
            </p>
          )}
          {rows.map((n) => (
            <div key={n.id} className={`tr${n.pinned ? ' pin' : ''}`}>
              <span className="k">{n.pinned ? '필독' : n.category}</span>
              <div className="tt2">
                <Link className={n.unread ? 'un' : ''} to={`/notices/${n.id}`}>
                  {n.title}
                </Link>
                {n.hasAttachment && (
                  <svg viewBox="0 0 24 24" aria-label="첨부">
                    <path d={CLIP} />
                  </svg>
                )}
                {n.commentCount > 0 && <em>[{n.commentCount}]</em>}
              </div>
              <span className="w">{n.author}</span>
              <span className="d">{dot(n.createdAt)}</span>
              <span className="c">{n.views}</span>
            </div>
          ))}
        </div>
        <div className="pg">
          <span style={{ width: '200px' }}>{total ? `${total}건 중 ${from}–${to}` : ''}</span>
          <div className="pages">
            <span role="button" tabIndex={0} style={{ cursor: pageNo ? 'pointer' : 'default' }} onClick={() => pageNo > 0 && go({ page: pageNo - 1 })}>
              ‹
            </span>
            {nums.map((n) => (
              <span key={n} className={n === pageNo ? 'on' : ''} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => go({ page: n })}>
                {n + 1}
              </span>
            ))}
            <span
              role="button"
              tabIndex={0}
              style={{ cursor: pageNo < pages - 1 ? 'pointer' : 'default' }}
              onClick={() => pageNo < pages - 1 && go({ page: pageNo + 1 })}
            >
              ›
            </span>
          </div>
          <span style={{ width: '200px' }} />
        </div>
      </main>
    </div>
  );
}
