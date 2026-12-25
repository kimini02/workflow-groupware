import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { boardApi } from '@/api/project';
import { useAuthStore } from '@/store/authStore';
import { useAssistantStore } from '@/store/assistantStore';
import { useFloPanelStore } from '@/store/floPanelStore';
import { QUESTION_MAX_LENGTH, REFUSE_TITLES } from '@/lib/assistant';
import useAssistantChat from './useAssistantChat';
import { LeaveDraftCard, MadeList, ResultTable, Rich, Source, SplitDraft, TaskList } from './AnswerBlocks';
import '@/pages/design/assistantPanel.css';
import '@/pages/design/assistant.css';

const PROJECT_TABS = { board: '보드', list: '목록', roadmap: '로드맵', meetings: '회의록', files: '자료' };
const PAGE_LABELS = [
  ['/approvals', '전자결재'],
  ['/attendance', '근태·휴가'],
  ['/calendar', '캘린더'],
  ['/projects', '프로젝트'],
  ['/notices', '공지·게시판'],
  ['/edocs', '전자문서'],
  ['/org-chart', '조직도'],
];
const GENERAL_CHIPS = ['내가 결재할 문서 있어?', '이번 주 팀 휴가자', '남은 연차'];

/** 지금 보는 화면: 프로젝트 화면이면 프로젝트 id 와 탭을 알려 줍니다. */
function useScreen() {
  const { pathname } = useLocation();
  return useMemo(() => {
    const m = matchPath('/projects/:id/*', pathname);
    if (m && /^\d+$/.test(m.params.id)) {
      const tab = m.params['*'].split('/')[0] || 'board';
      return { projectId: Number(m.params.id), tab: PROJECT_TABS[tab] ? tab : 'board' };
    }
    return { label: PAGE_LABELS.find(([p]) => pathname === p || pathname.startsWith(`${p}/`))?.[1] || null };
  }, [pathname]);
}

function Reply({ turn, members, projectId, onMade, onClose }) {
  if (turn.error) return <p className="nt er">{turn.error}</p>;
  if (!turn.result) return <p className="wait">답을 만드는 중…</p>;
  const r = turn.result;
  if (r.status === 'FAILED') return <p className="nt er">답을 끝까지 만들지 못했어요. 질문을 조금 바꿔 보세요.</p>;
  const made = turn.made;
  return (
    <>
      {r.status === 'REFUSE' && (
        <p className="nt">
          <b>{REFUSE_TITLES[r.refuseReason]}</b>
          {r.answer}
        </p>
      )}
      {r.status === 'CLARIFY' && <p className="nt">{r.answer}</p>}
      {r.status === 'ANSWER' && (
        <p>
          <Rich text={made ? `할 일에 업무 **${made.made.length}개**를 만들었어요.` : r.answer} />
        </p>
      )}
      {r.status === 'ANSWER' && !made && (
        <>
          {r.table && <ResultTable table={r.table} />}
          {r.tasks && <TaskList projectId={projectId} tasks={r.tasks} />}
          {r.draft && <LeaveDraftCard draft={r.draft} />}
          {r.split && <SplitDraft split={r.split} members={members} onMade={onMade} />}
          {r.note && <p className="sm2">{r.note}</p>}
        </>
      )}
      {made && <MadeList made={made} />}
      {r.status === 'ANSWER' && !r.draft && !r.split && !made && (
        <>
          {r.source && <Source result={r} />}
          {!r.source &&
            (r.links || []).map((link) => (
              <p key={link.path} className="sm2">
                <Link to={link.path} onClick={onClose}>
                  {link.label} ›
                </Link>
              </p>
            ))}
        </>
      )}
    </>
  );
}

/**
 * 화면 속 AI 패널: 플로 동그라미를 누르면 오른쪽에서 420px 로 열립니다.
 * '보고 있는 화면'을 AI에게 알려(프로젝트 화면이면 그 프로젝트) 그 화면에 맞는 질문에 답합니다.
 * 대화는 패널이 닫혀도 이 화면을 벗어나기 전까지 남고, 새로고침하면 사라집니다.
 */
export default function FloPanel() {
  const open = useFloPanelStore((s) => s.open);
  const close = useFloPanelStore((s) => s.close);
  const demo = useAuthStore((s) => s.demo);
  const available = useAssistantStore((s) => s.available);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const screen = useScreen();
  const [board, setBoard] = useState(null);
  const context = useMemo(() => (screen.projectId ? { projectId: screen.projectId } : undefined), [screen.projectId]);
  const chat = useAssistantChat(context);
  const { turns, draft, setDraft, send, busy, patch, reset } = chat;
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const lastProject = useRef(null);

  // 프로젝트 이름·팀원(담당 고르기용)
  useEffect(() => {
    if (!open || !screen.projectId) {
      setBoard(null);
      return undefined;
    }
    let alive = true;
    boardApi
      .board(screen.projectId)
      .then((b) => alive && setBoard(b))
      .catch(() => alive && setBoard(null));
    return () => {
      alive = false;
    };
  }, [open, screen.projectId]);

  // 다른 프로젝트로 옮기면 대화를 비웁니다(이전 프로젝트 업무 목록이 남아 헷갈리지 않게).
  useEffect(() => {
    if (lastProject.current !== null && lastProject.current !== (screen.projectId ?? 0)) reset();
    lastProject.current = screen.projectId ?? 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen.projectId]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  useEffect(() => {
    if (turns.length > 0) endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [turns]);
  // 화면 이동 때 패널을 닫습니다(채팅·AI 비서 화면은 자체 입력창이 있음)
  useEffect(() => {
    if (open && ['/assistant', '/chat'].some((p) => pathname === p || pathname.startsWith(`${p}/`))) close();
  }, [pathname, open, close]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!open) return null;

  const title = board?.project?.title;
  const ctxLabel = screen.projectId
    ? title
      ? `${title} ${PROJECT_TABS[screen.tab]}`
      : '프로젝트'
    : screen.label || '지금 화면';
  const chips = screen.projectId
    ? [
        { label: '지난주 보고서 써 줘', go: `/projects/${screen.projectId}/reports/new` },
        { label: '기한 지난 업무 알려 줘' },
        { label: `${board?.project?.key || 'WF'}-11을 작은 업무로 쪼개 줘` },
      ]
    : GENERAL_CHIPS.map((label) => ({ label }));
  const usable = !demo && available !== false;

  const onKeyDown = (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    if (!busy && draft.trim()) send(draft);
  };

  return (
    <div className="flo-panel pg-Asst">
      <div className="dim2" onClick={close} aria-hidden="true" />
      <aside className="ap" aria-label="AI 비서 패널">
        <div className="aph">
          <span className="apm" aria-hidden="true" />
          <b>AI 비서</b>
          <Link to="/assistant?new=1" onClick={close}>
            크게 보기 ↗
          </Link>
          <button type="button" className="x" onClick={close} aria-label="패널 닫기">
            ✕
          </button>
        </div>
        <div className="ctx">
          보고 있는 화면 · <b>{ctxLabel}</b>
        </div>
        <div className="apb">
          {!usable ? (
            <p className="nt">{demo ? '시연에서는 AI 비서를 막아 두었어요.' : '지금은 AI 비서를 쓸 수 없어요.'}</p>
          ) : (
            <>
              <div className="sg">
                {chips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    disabled={busy && !chip.go}
                    onClick={() => {
                      if (chip.go) {
                        close();
                        navigate(chip.go);
                      } else send(chip.label);
                    }}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
              {turns.map((turn) => (
                <div key={turn.id}>
                  <div className="q2">
                    <span>{turn.question}</span>
                  </div>
                  <div className="a2">
                    <span className="apm s" aria-hidden="true" />
                    <div aria-live="polite">
                      <Reply
                        turn={turn}
                        members={board?.members || []}
                        projectId={screen.projectId}
                        onMade={(made) => patch(turn.id, { made })}
                        onClose={close}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </>
          )}
        </div>
        <form
          className="apin"
          onSubmit={(e) => {
            e.preventDefault();
            if (usable && !busy && draft.trim()) send(draft);
          }}
        >
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={QUESTION_MAX_LENGTH}
            disabled={!usable}
            placeholder={screen.projectId ? '이 프로젝트에 대해 물어보세요' : '이 화면에 대해 물어보세요'}
            aria-label="질문"
          />
          <button type="submit" aria-label="보내기" disabled={!usable || busy || !draft.trim()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        </form>
      </aside>
    </div>
  );
}
