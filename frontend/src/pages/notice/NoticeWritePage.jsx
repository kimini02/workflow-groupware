import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { noticeApi } from '@/api/notice';
import { getErrorMessage } from '@/lib/errors';
import { isMissing } from '@/lib/missing';
import { toast } from '@/lib/toast';
import { DtSoon } from '@/components/detail/Dt';
import { useAuthStore } from '@/store/authStore';
import '@/pages/design/detail.css';

const BOARDS = [
  ['notice', '공지사항'],
  ['free', '자유 게시판'],
  ['team', '우리 팀 게시판'],
];
const CATS = ['인사', '총무', 'IT', '일반'];

/** 글쓰기 (P3): 올릴 곳 · 분류(공지만) · 제목 · 내용 · 필독(공지만) */
export default function NoticeWritePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const first = params.get('board');
  const teamName = useAuthStore((s) => s.user?.department?.name || s.user?.departmentName);
  const [board, setBoard] = useState(BOARDS.some(([k]) => k === first) ? first : 'notice');
  const [category, setCategory] = useState('일반');
  const [pinned, setPinned] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [soon, setSoon] = useState(false);

  const ok = title.trim() && body.trim();
  const submit = async () => {
    if (!ok || busy) return;
    setBusy(true);
    try {
      const post = await noticeApi.create({ board, category, title: title.trim(), body, pinned });
      toast('글을 올렸어요');
      navigate(`/notices/${post.id}`, { replace: true });
    } catch (err) {
      if (isMissing(err)) setSoon(true);
      else toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (soon)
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
          <h1>글쓰기</h1>
        </div>
        <div className="fm" style={{ maxWidth: 820 }}>
          <div className="fr">
            <span className="k">올릴 곳</span>
            <div className="seg" role="group" aria-label="올릴 곳">
              {BOARDS.map(([key, label]) => (
                <button key={key} type="button" className={board === key ? 'on' : ''} onClick={() => setBoard(key)}>
                  {key === 'team' && teamName ? `${teamName} 게시판` : label}
                </button>
              ))}
            </div>
          </div>
          {board === 'notice' && (
            <div className="fr">
              <span className="k">분류</span>
              <div className="chips">
                {CATS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip${category === c ? ' on' : ''}`}
                    onClick={() => setCategory(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="fr">
            <label className="k" htmlFor="nw-title">
              제목<span className="req">*</span>
            </label>
            <input
              id="nw-title"
              className="in"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="제목을 입력해 주세요"
            />
          </div>
          <div className="fr">
            <label className="k" htmlFor="nw-body">
              내용<span className="req">*</span>
            </label>
            <textarea
              id="nw-body"
              className="in"
              rows={12}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="내용을 입력해 주세요"
            />
          </div>
          {board === 'notice' && (
            <div className="fr">
              <span className="k">필독</span>
              <label className="ck">
                <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
                목록 맨 위에 고정하고 안 읽은 사람에게 알려요
              </label>
            </div>
          )}
        </div>
        <div className="btm" style={{ maxWidth: 820 }}>
          <Link className="b l" to={board === 'notice' ? '/notices' : `/boards/${board}`}>
            취소
          </Link>
          <button type="button" className={`b p l${ok && !busy ? '' : ' off'}`} disabled={!ok || busy} onClick={submit}>
            올리기
          </button>
        </div>
      </main>
    </div>
  );
}
