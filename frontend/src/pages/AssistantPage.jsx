import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { assistantApi } from '@/api/assistant';
import { useAuthStore } from '@/store/authStore';
import { useAssistantStore } from '@/store/assistantStore';
import { QUESTION_MAX_LENGTH, REFUSE_TITLES, SLOW_AFTER_MS, greetingName } from '@/lib/assistant';
import { getErrorCode, getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { Button, EmptyState, PageLoader, Spinner } from '@/components/ui';
import Flo from '@/components/assistant/Flo';
import useAssistantChat from '@/components/assistant/useAssistantChat';
import { LeaveDraftCard, MadeList, ResultTable, Rich, Source, SplitDraft, TaskList } from '@/components/assistant/AnswerBlocks';
import '@/pages/design/assistant.css';

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const CHIPS = ['내가 결재할 문서 있어?', '이번 주 팀 휴가자', '남은 연차', '12월 남은 공휴일'];

/** 쓸 수 없는 사람이 주소로 들어오면 이유를 알려 주고 홈으로 보냅니다. */
function LeaveToHome({ message }) {
  const navigate = useNavigate();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    toast.info(message);
    navigate('/home', { replace: true });
  }, [message, navigate]);
  return null;
}

function Waiting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <p className="wait">
      <Spinner size={16} />
      {slow ? '조금 더 걸리고 있어요' : '답을 만드는 중…'}
    </p>
  );
}

/** 답 아래 '복사 · 답이 틀렸어요' (시안에는 없지만 기존 기능이라 마우스를 올리면 보이게 남김) */
function Actions({ answer, requestId }) {
  const [step, setStep] = useState('idle'); // idle | choosing | done
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(answer).replace(/\*\*|\[\[|\]\]/g, ''));
      toast.success('답을 복사했어요.');
    } catch {
      toast.error('복사하지 못했어요. 글을 끌어서 복사해 주세요.');
    }
  };
  const send = async (reason) => {
    try {
      await assistantApi.feedback(requestId, reason);
      setStep('done');
    } catch (error) {
      if (getErrorCode(error) === 'DUPLICATE_RESOURCE') setStep('done');
      else toast.error(getErrorMessage(error, '보내지 못했어요. 잠시 뒤 다시 눌러 주세요.'));
    }
  };
  return (
    <>
      <div className="acts">
        <button type="button" onClick={copy}>
          복사
        </button>
        {requestId && step !== 'done' && (
          <button type="button" onClick={() => setStep(step === 'idle' ? 'choosing' : 'idle')}>
            답이 틀렸어요
          </button>
        )}
        {step === 'done' && <span role="status">알려 줘서 고마워요</span>}
      </div>
      {step === 'choosing' && (
        <div className="acts" style={{ opacity: 1, flexWrap: 'wrap' }} role="group" aria-label="틀린 이유">
          {[
            ['WRONG_NUMBER', '숫자·날짜가 틀려요'],
            ['WRONG_PERSON', '사람이 틀려요'],
            ['SHOULD_REFUSE', '답하면 안 되는 내용이에요'],
            ['OTHER', '그 밖의 이유'],
          ].map(([value, label]) => (
            <button key={value} type="button" onClick={() => send(value)} style={{ color: '#1d4f98' }}>
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Reply({ turn, members, onMade }) {
  if (turn.error) return <p className="nt er">{turn.error}</p>;
  if (!turn.result) return <Waiting />;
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
      {r.status === 'CLARIFY' && (
        <p className="nt">
          <b>조금 더 알려 주세요</b>
          {r.answer}
        </p>
      )}
      {r.status === 'ANSWER' && (
        <p>
          <Rich text={made ? `할 일에 업무 **${made.made.length}개**를 만들었어요.` : r.answer} />
        </p>
      )}
      {r.status === 'ANSWER' && !made && (
        <>
          {r.table && <ResultTable table={r.table} />}
          {r.tasks && <TaskList projectId={r.tasks[0]?.projectId} tasks={r.tasks} />}
          {r.draft && <LeaveDraftCard draft={r.draft} />}
          {r.split && <SplitDraft split={r.split} members={members} onMade={onMade} />}
          {r.note && <p className="sm2">{r.note}</p>}
        </>
      )}
      {made && <MadeList made={made} />}
      {r.status === 'ANSWER' && !r.draft && !r.split && <Source result={r} />}
      <Actions answer={r.answer} requestId={r.requestId} />
    </>
  );
}

const dayLabel = () => {
  const d = new Date();
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`;
};

function HelpPanel({ onClose }) {
  return (
    <aside className="rc">
      <div className="tiph">
        <b>도움말</b>
        <button type="button" onClick={onClose} aria-label="도움말 닫기">
          ✕
        </button>
      </div>
      <div className="sec" style={{ marginTop: 0 }}>
        <h3>AI가 볼 수 있는 것</h3>
        <ul className="see">
          <li>내 근태·연차</li>
          <li>내가 결재할 문서</li>
          <li>
            우리 부서 휴가자<small>승인된 휴가만, 사유는 빼고</small>
          </li>
          <li>회사 일정·공휴일</li>
        </ul>
      </div>
      <div className="sec">
        <h3>볼 수 없는 것</h3>
        <ul className="see no">
          <li>다른 사람의 근태 기록</li>
          <li>휴가·결재 사유</li>
          <li>급여</li>
        </ul>
      </div>
      <div className="keep">질문만 기록하고, 답 내용은 저장하지 않아요. 결재 올리기·승인은 AI가 하지 않아요.</div>
    </aside>
  );
}

/** 대화는 이 컴포넌트의 상태에만 있어, 페이지를 떠나면 사라집니다(서버에도 답을 저장하지 않습니다). */
function Conversation() {
  const user = useAuthStore((s) => s.user);
  const [params, setParams] = useSearchParams();
  const chat = useAssistantChat();
  const { turns, draft, setDraft, send, reset, busy, started, patch } = chat;
  const [help, setHelp] = useState(true);
  const [members, setMembers] = useState([]);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const asked = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [started]);

  useEffect(() => {
    if (turns.length > 0) endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [turns]);

  // 왼쪽 '새 대화' · '최근 질문'에서 들어온 주소(?new=1, ?q=질문)
  useEffect(() => {
    if (params.get('new')) {
      reset();
      setHelp(true);
      asked.current = null;
      setParams({}, { replace: true });
      return;
    }
    const q = params.get('q');
    if (q && asked.current !== q) {
      asked.current = q;
      setHelp(false);
      send(q);
      setParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  // 업무 쪼개기 초안에서 담당을 고를 때 쓸 프로젝트 팀원
  useEffect(() => {
    const projectId = turns.find((t) => t.result?.split)?.result.split.projectId;
    if (!projectId || members.length) return;
    import('@/api/project').then(({ boardApi }) => boardApi.board(projectId)).then((b) => setMembers(b.members)).catch(() => {});
  }, [turns, members.length]);

  const submit = (text) => {
    setHelp(false);
    send(text);
  };

  const onKeyDown = (event) => {
    // 한글 조합 중의 Enter는 글자를 확정하는 키라 보내지 않습니다.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!busy && draft.trim()) submit(draft);
  };

  const showHelp = help;
  return (
    <div className={`pg-Asst${showHelp ? ' help' : ''}`} style={{ position: 'relative', height: 'calc(100vh - 66px)', minHeight: 560 }}>
      <section className="chat">
        {started && !showHelp && (
          <button type="button" className="tipb" onClick={() => setHelp(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </svg>
            AI가 볼 수 있는 것
          </button>
        )}
        {!started ? (
          <div className="th emp">
            {/* 시안 PNG(⑦-7b)에는 마스코트가 없어 같은 높이의 빈자리만 둡니다(원본 HTML에는 있음). */}
            <div style={{ height: 180 }} aria-hidden="true" />
            <h2>{greetingName(user?.name)} 님, 뭐가 궁금하세요?</h2>
            <p>근태·연차·결재·팀 휴가를 물어보면 WorkFlow 기록에서 찾아 드려요.</p>
            <div className="chips2">
              {CHIPS.map((c) => (
                <button key={c} type="button" onClick={() => submit(c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="th">
            <div className="day">{dayLabel()}</div>
            {turns.map((turn) => (
              <div key={turn.id}>
                <div className="q">
                  <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{turn.question}</span>
                </div>
                <div className="a">
                  {/* 시안(⑦-7)의 답 줄에는 마스코트가 없어, 자리만 남기고 그리지 않습니다. */}
                  <span className="am" aria-hidden="true" />
                  <div style={{ minWidth: 0 }} aria-live="polite">
                    <Reply
                      turn={turn}
                      members={members}
                      onMade={(made) => patch(turn.id, { made })}
                    />
                  </div>
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
        )}
        <form
          className="box"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && draft.trim()) submit(draft);
          }}
        >
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={QUESTION_MAX_LENGTH}
            placeholder="궁금한 걸 물어보세요"
            aria-label="질문"
          />
          <div className="bt">
            <small>
              숫자는 WorkFlow 기록에서 가져와요
              {draft.length >= QUESTION_MAX_LENGTH - 30 && ` · ${QUESTION_MAX_LENGTH - draft.length}자 남음`}
            </small>
            <button type="submit" className="send" aria-label="보내기" disabled={busy || !draft.trim()}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 19V5M6 11l6-6 6 6" />
              </svg>
            </button>
          </div>
        </form>
      </section>
      {showHelp && <HelpPanel onClose={() => setHelp(false)} />}
    </div>
  );
}

export default function AssistantPage() {
  const demo = useAuthStore((s) => s.demo);
  const available = useAssistantStore((s) => s.available);
  const error = useAssistantStore((s) => s.error);
  const check = useAssistantStore((s) => s.check);

  useEffect(() => {
    if (!demo) check();
  }, [demo, check]);

  if (demo) return <LeaveToHome message="시연에서는 AI 비서를 막아 두었어요." />;
  if (available === false) return <LeaveToHome message="지금은 AI 비서를 쓸 수 없어요." />;
  if (available === null) {
    return error ? (
      <div className="flex flex-col items-center py-24">
        <Flo mood="sorry" size={80} />
        <EmptyState
          title="AI 비서에 연결하지 못했어요"
          description="인터넷 연결을 확인하고 다시 시도해 주세요."
          action={<Button onClick={check}>다시 시도</Button>}
          className="py-4"
        />
      </div>
    ) : (
      <PageLoader />
    );
  }
  return <Conversation />;
}
