import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { noticeApi } from '@/api/notice';
import { getErrorMessage } from '@/lib/errors';
import { DtEmpty, DtError, DtSkeleton } from '@/components/detail/Dt';
import ComingSoon from '@/components/ui/ComingSoon';
import '@/pages/design/ToneNotice.css';
import '@/pages/design/detail.css';

const TABS = ['전체', '인사', '총무', 'IT', '일반'];
const SIZE = 10;
const CLIP = 'M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7';
const dot = (iso) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;

const BOARDS = {
  notice: { title: '공지사항', empty: '공지가 없어요', label: (n) => (n.pinned ? '필독' : n.category) },
  free: { title: '자유 게시판', empty: '아직 올라온 글이 없어요', label: () => '자유' },
  team: { title: '우리 팀 게시판', empty: '아직 올라온 글이 없어요', label: () => '팀' },
  mine: {
    title: '내가 쓴 글',
    empty: '아직 쓴 글이 없어요',
    label: (n) => (n.board === 'free' ? '자유' : n.board === 'team' ? '팀' : n.pinned ? '필독' : n.category),
  },
};

/** 공지사항·게시판·내가 쓴 글 목록 (시안 ⑦-5): 분류 탭(공지만) · 검색 · 10건씩 쪽 나누기 */
export default function NoticeListPage({ board = 'notice' }) {
  const meta = BOARDS[board];
  const [tick, setTick] = useState(0);
  const [params, setParams] = useSearchParams();
  const category = board === 'notice' && TABS.includes(params.get('category')) ? params.get('category') : '전체';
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
    setData(null);
    setMissing(false);
    noticeApi
      .list({
        category: category === '전체' ? undefined : category,
        board: board === 'notice' || board === 'mine' ? undefined : board,
        mine: board === 'mine' ? '1' : undefined,
        q: q || undefined,
        page: pageNo,
        size: SIZE,
      })
      .then((r) => alive && setData(r))
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [category, q, pageNo, board, tick]);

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
          <ComingSoon name={meta.title} />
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
            {meta.title}
            <span>{info ? `${total}건` : ''}</span>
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
              aria-label={`${meta.title} 검색`}
            />
          </form>
          <Link
            className="wr"
            to={board === 'notice' ? '/notices/new' : `/notices/new?board=${board === 'mine' ? 'free' : board}`}
          >
            글쓰기
          </Link>
        </div>
        <div className="tabs">
          {(board === 'notice' ? TABS : ['전체']).map((t) => (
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
          {!data && !failed && <DtSkeleton rows={5} />}
          {failed && <DtError onRetry={() => setTick((n) => n + 1)} />}
          {data && !rows.length && (
            <DtEmpty
              text={q ? `‘${q}’에 맞는 글이 없어요` : meta.empty}
              action={
                !q && board !== 'notice' ? (
                  <Link
                    className="dt-btn p"
                    to={`/notices/new?board=${board === 'mine' ? 'free' : board}`}
                    style={{ display: 'inline-flex', alignItems: 'center' }}
                  >
                    글쓰기
                  </Link>
                ) : null
              }
            />
          )}
          {rows.map((n) => (
            <div key={n.id} className={`tr${n.pinned ? ' pin' : ''}`}>
              <span className="k">{meta.label(n)}</span>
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
            <span
              role="button"
              tabIndex={0}
              style={{ cursor: pageNo ? 'pointer' : 'default' }}
              onClick={() => pageNo > 0 && go({ page: pageNo - 1 })}
            >
              ‹
            </span>
            {nums.map((n) => (
              <span
                key={n}
                className={n === pageNo ? 'on' : ''}
                role="button"
                tabIndex={0}
                style={{ cursor: 'pointer' }}
                onClick={() => go({ page: n })}
              >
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
