import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { noticeApi } from '@/api/notice';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import '@/pages/design/ToneNoticeView.css';

const CLIP =
  'M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7';
const dotDay = (iso) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;
const dotTime = (iso) => `${dotDay(iso)} ${iso.slice(11, 16)}`;
const full = (iso) => `${iso.slice(0, 4)}.${dotDay(iso)} ${iso.slice(11, 16)}`;

/** 본문 줄 → 시안 모양: 앞쪽 글 · 번호 목록('· ' 로 시작하는 줄) · 맨 아래 안내(※·문의) */
function Article({ lines }) {
  const blocks = [];
  lines.forEach((line) => {
    const last = blocks[blocks.length - 1];
    if (line.startsWith('· ')) {
      const text = line.slice(2);
      if (last?.type === 'ol') last.items.push(text);
      else blocks.push({ type: 'ol', items: [text] });
    } else if (/^(※|문의)/.test(line)) {
      if (last?.type === 'note') last.lines.push(line);
      else blocks.push({ type: 'note', lines: [line] });
    } else if (last?.type === 'p') last.lines.push(line);
    else blocks.push({ type: 'p', lines: [line] });
  });
  const br = (arr) => arr.flatMap((t, i) => (i ? [<br key={`b${i}`} />, t] : [t]));
  return (
    <div className="art">
      {blocks.map((b, i) =>
        b.type === 'ol' ? (
          <ol key={i}>
            {b.items.map((t, k) => (
              <li key={k}>{t}</li>
            ))}
          </ol>
        ) : (
          <p key={i} className={b.type === 'note' ? 'note' : undefined}>
            {br(b.lines)}
          </p>
        ),
      )}
    </div>
  );
}

/** 공지사항 글 보기 (시안 ⑦-5b) */
export default function NoticeViewPage() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const numeric = /^\d+$/.test(id);

  useEffect(() => {
    if (!numeric) return undefined;
    let alive = true;
    setPost(null);
    setError('');
    noticeApi
      .get(id)
      .then((r) => alive && setPost(r))
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404 && err?.response?.data?.code !== 'NOTICE_NOT_FOUND') setMissing(true);
        else setError(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [id, numeric]);

  // '글쓰기'(/notices/new)는 시안에 화면이 없어 준비 중으로 안내합니다.
  if (!numeric || missing)
    return (
      <div className="pg-ToneNoticeView pg-root">
        <main className="main">
          <ComingSoon name={numeric ? '공지사항' : '글쓰기'} />
        </main>
      </div>
    );
  if (error && !post) return <EmptyState title="글을 열 수 없습니다" description={error} />;
  if (!post) return <PageLoader />;

  const tops = post.comments.filter((c) => !c.parentId);
  const repliesOf = (cid) => post.comments.filter((c) => c.parentId === cid);
  const parent = replyTo && post.comments.find((c) => c.id === replyTo);

  const submit = async () => {
    const content = text.trim();
    if (!content || busy) return;
    setBusy(true);
    try {
      const c = await noticeApi.comment(post.id, content, replyTo);
      setPost((p) => ({ ...p, comments: [...p.comments, c], commentCount: p.comments.length + 1 }));
      setText('');
      setReplyTo(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const Comment = ({ c, reply }) => (
    <div className={`c1${reply ? ' re' : ''}`}>
      {reply ? (
        <svg className="arr" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 4v8a4 4 0 004 4h8" />
          <path d="M15 13l3 3-3 3" />
        </svg>
      ) : (
        <a
          className="rp"
          href="#"
          aria-label="답글"
          title="답글"
          onClick={(e) => {
            e.preventDefault();
            setReplyTo(c.id);
            inputRef.current?.focus();
          }}
        >
          <svg viewBox="0 0 24 24">
            <path d="M10 8L5 12.5 10 17" />
            <path d="M5 12.5h9a5 5 0 015 5V19" />
          </svg>
        </a>
      )}
      <div className="who">
        {c.author}
        {c.byAuthor && <em>작성자</em>}
        <small>
          {c.dept} · {dotTime(c.createdAt)}
        </small>
      </div>
      <p>{c.content}</p>
    </div>
  );

  return (
    <div className="pg-ToneNoticeView pg-root">
      <main className="main">
        <div className="crumb">
          <span>공지사항 › {post.category}</span>
          <Link className="bk" to="/notices">
            목록
          </Link>
        </div>
        <div className="hd2">
          <h1>
            {post.pinned && <span className="tag">필독</span>}
            {post.title}
          </h1>
          <div className="meta">
            <span>
              <b>{post.author.split(' · ').slice(-1)[0]}</b>
              {post.author.includes(' · ') ? ` · ${post.author.split(' · ')[0]}` : ''}
            </span>
            <span>{full(post.createdAt)}</span>
            <span>조회 {post.views}</span>
          </div>
        </div>
        <Article lines={post.body} />
        {post.attachments.length > 0 && (
          <div className="files">
            {post.attachments.map((f) => (
              <div key={f.name}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={CLIP} />
                </svg>
                {f.name}
                <span>{f.size}</span>
              </div>
            ))}
          </div>
        )}
        <section className="cm">
          <h3>
            댓글<span>{post.comments.length}</span>
          </h3>
          {tops.map((c) => (
            <div key={c.id} style={{ display: 'contents' }}>
              <Comment c={c} />
              {repliesOf(c.id).map((r) => (
                <Comment key={r.id} c={r} reply />
              ))}
            </div>
          ))}
          <div className="inp">
            <div>
              <input
                ref={inputRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    submit();
                  }
                  if (e.key === 'Escape') setReplyTo(null);
                }}
                maxLength={500}
                placeholder={parent ? `${parent.author}님에게 답글 남기기` : '댓글 남기기'}
                aria-label="댓글"
              />
            </div>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                submit();
              }}
              style={{ opacity: text.trim() ? 1 : 0.85 }}
            >
              등록
            </a>
          </div>
        </section>
        <div className="nav2">
          <div>
            <span>이전 글</span>
            {post.prev ? <Link to={`/notices/${post.prev.id}`}>{post.prev.title}</Link> : <a>없음</a>}
            <em>{post.prev ? dotDay(post.prev.createdAt) : ''}</em>
          </div>
          <div>
            <span>다음 글</span>
            {post.next ? <Link to={`/notices/${post.next.id}`}>{post.next.title}</Link> : <a>없음</a>}
            <em>{post.next ? dotDay(post.next.createdAt) : ''}</em>
          </div>
        </div>
      </main>
    </div>
  );
}
