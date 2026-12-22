import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FolderKanban } from 'lucide-react';
import { projectExtraApi } from '@/api/projectExtra';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import ProjectShell from '@/components/project/ProjectShell';
import useProjectBoard from '@/components/project/useProjectBoard';
import '@/pages/design/ToneMeetingDraft.css';

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const koShort = (d) => {
  const day = new Date(`${d}T00:00:00Z`);
  return `${day.getUTCMonth() + 1}월 ${day.getUTCDate()}일(${WD[day.getUTCDay()]})`;
};
const md = (d) => (d ? `${d.slice(5, 7)}/${d.slice(8, 10)}` : '마감');
const stopLink = (fn) => (e) => {
  e.preventDefault();
  fn?.();
};

export default function MeetingDraftPage() {
  const { id, mid } = useParams();
  const navigate = useNavigate();
  const { board, error } = useProjectBoard(id);
  const [meeting, setMeeting] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [summary, setSummary] = useState('');
  const [decisions, setDecisions] = useState([]);
  const [todos, setTodos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    let alive = true;
    projectExtraApi
      .meeting(id, mid)
      .then((m) => {
        if (!alive) return;
        setMeeting(m);
        setSummary(m.summary || '');
        setDecisions(m.decisions.map((d) => ({ text: d.text, at: d.at })));
        setTodos(
          m.todos.map((t) => ({
            text: t.text,
            assigneeId: t.assignee?.id ?? '',
            due: t.due || '',
            at: t.at,
            checked: t.checked ?? !t.taskKey,
            taskKey: t.taskKey,
          })),
        );
      })
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404 && err?.response?.data?.code !== 'MEETING_NOT_FOUND') setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [id, mid]);

  if (error && !board) return <EmptyState icon={FolderKanban} title="회의록을 열 수 없습니다" description={error} />;
  if (!board) return <PageLoader />;

  let body;
  if (missing) body = <ComingSoon name="회의록" />;
  else if (failed) body = <p style={{ color: '#8b95a1' }}>{failed}</p>;
  else if (!meeting) body = <PageLoader />;
  else {
    const missingDue = todos.filter((t) => t.checked && !t.due).length;
    const isDraft = meeting.state === 'DRAFT';
    const setDec = (i, patch) => setDecisions((l) => l.map((d, k) => (k === i ? { ...d, ...patch } : d)));
    const setTodo = (i, patch) => setTodos((l) => l.map((t, k) => (k === i ? { ...t, ...patch } : t)));
    const nameOf = (uid) => board.members.find((m) => m.id === Number(uid))?.name;

    const save = async () => {
      setBusy(true);
      setSaveError('');
      try {
        await projectExtraApi.confirmMeeting(id, mid, {
          summary,
          decisions: decisions.map(({ text, at }) => ({ text, at })),
          todos: todos.map((t) => ({ text: t.text, assigneeId: t.assigneeId ? Number(t.assigneeId) : null, due: t.due || null, checked: t.checked && !t.taskKey })),
        });
        toast.success('회의록을 저장했어요.');
        navigate(`/projects/${id}/meetings?m=${mid}`);
      } catch (err) {
        setSaveError(getErrorMessage(err));
      } finally {
        setBusy(false);
      }
    };
    const discard = async () => {
      if (!window.confirm('초안을 버릴까요? 되돌릴 수 없어요.')) return;
      try {
        await projectExtraApi.discardMeeting(id, mid);
        toast.success('초안을 버렸어요.');
        navigate(`/projects/${id}/meetings`);
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
    };
    const soon = () => toast.info('목업에는 녹음 파일이 없어요.');

    const fieldProps = (key, value, onChange, placeholder) =>
      editing === key ? (
        <input
          autoFocus
          className="fld"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setEditing(null)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          style={{ border: 0, outline: 0, boxShadow: 'inset 0 0 0 1.5px #2456a0', background: '#fff', font: 'inherit' }}
        />
      ) : (
        <div className="fld" role="button" tabIndex={0} onClick={() => setEditing(key)} onKeyDown={(e) => e.key === 'Enter' && setEditing(key)} style={{ cursor: 'text', ...(value ? null : { color: '#b0b8c1' }) }}>
          {value || placeholder}
        </div>
      );

    body = (
      <>
        <div className="dh">
          <div>
            <Link className="bk2" to={`/projects/${id}/meetings`}>
              ‹ 회의록
            </Link>
            <h2>
              {meeting.title}
              {isDraft && <span className="dr">AI 초안 · 확인 전</span>}
            </h2>
            <div className="mmeta">
              <span>
                {koShort(meeting.date)} {meeting.startTime}
              </span>
              <span>참석 {meeting.attendees.map((a) => a.name).join(', ') || '—'}</span>
              {meeting.hasAudio && (
                <>
                  <a className="lk6" href="#" onClick={stopLink(soon)}>
                    ▶ 녹음 듣기 {meeting.audioMinutes}분
                  </a>
                  <a className="lk6" href="#" onClick={stopLink(soon)}>
                    받아쓴 글 보기 ›
                  </a>
                </>
              )}
            </div>
          </div>
          <div className="acts">
            {isDraft ? (
              <a className="cn" href="#" onClick={stopLink(discard)}>
                초안 버리기
              </a>
            ) : (
              <Link className="cn" to={`/projects/${id}/meetings?m=${mid}`}>
                취소
              </Link>
            )}
            <a className="go2" href="#" style={busy ? { opacity: 0.5, pointerEvents: 'none' } : undefined} onClick={stopLink(save)}>
              확인하고 저장
            </a>
          </div>
        </div>
        <div className="dv">
          <section className="dfx">
            <p className="tip">
              {isDraft && meeting.source === 'AI'
                ? 'AI가 만든 초안이에요. 고칠 곳을 누르면 바로 고칠 수 있어요. 오른쪽 시각을 누르면 그 부분의 받아쓴 글이 열려요.'
                : '고칠 곳을 누르면 바로 고칠 수 있어요.'}
            </p>
            <dl className="kv5">
              <dt>요약</dt>
              <dd>
                <textarea
                  className="area"
                  rows={Math.max(1, Math.ceil(summary.length / 62))}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="회의에서 이야기한 내용을 짧게 적어 주세요."
                  style={{ width: '100%', border: 0, resize: 'none', outline: 0, font: 'inherit', display: 'block', boxSizing: 'border-box' }}
                />
                {meeting.source === 'AI' && (
                  <a
                    className="redo"
                    href="#"
                    onClick={stopLink(() => toast.info('목업에서는 다시 요약하지 않아요.'))}
                  >
                    AI로 다시 요약
                  </a>
                )}
              </dd>
              <dt>정한 것</dt>
              <dd>
                {decisions.map((d, i) => (
                  <div key={i} className={`row5${editing === `d${i}` ? ' edit' : ''}`}>
                    <span className="n5">{i + 1}</span>
                    {fieldProps(`d${i}`, d.text, (text) => setDec(i, { text }), '정한 내용')}
                    {d.at && (
                      <a className="ts" href="#" onClick={stopLink(soon)}>
                        {d.at}
                      </a>
                    )}
                    <span className="del" role="button" tabIndex={0} aria-label="지우기" style={{ cursor: 'pointer' }} onClick={() => setDecisions((l) => l.filter((_, k) => k !== i))}>
                      ✕
                    </span>
                  </div>
                ))}
                <a className="add5" href="#" onClick={stopLink(() => { setDecisions((l) => [...l, { text: '' }]); setEditing(`d${decisions.length}`); })}>
                  + 정한 것 추가
                </a>
              </dd>
              <dt>할 일</dt>
              <dd>
                <div className="hd5">
                  <span>업무로 만들 것만 체크</span>
                  <span>담당</span>
                  <span>마감</span>
                  <span />
                  <span />
                </div>
                {todos.map((t, i) => {
                  const noDue = t.checked && !t.due;
                  return (
                    <div key={i} className={`row5 tk5${t.checked ? '' : ' off'}`}>
                      {t.taskKey ? (
                        <span className="cb" title={`${t.taskKey}로 만들었어요`}>
                          <svg viewBox="0 0 24 24">
                            <path d="M5 12l5 5 9-10" />
                          </svg>
                        </span>
                      ) : (
                        <span role="checkbox" aria-checked={t.checked} tabIndex={0} className={t.checked ? 'cb' : 'cb0'} style={{ cursor: 'pointer' }} onClick={() => setTodo(i, { checked: !t.checked })} onKeyDown={(e) => e.key === ' ' && setTodo(i, { checked: !t.checked })}>
                          {t.checked && (
                            <svg viewBox="0 0 24 24">
                              <path d="M5 12l5 5 9-10" />
                            </svg>
                          )}
                        </span>
                      )}
                      {fieldProps(`t${i}`, t.text, (text) => setTodo(i, { text }), '할 일')}
                      <span className="sel" style={{ position: 'relative', cursor: 'pointer' }}>
                        {nameOf(t.assigneeId) || '담당'} ▾
                        <select aria-label="담당" value={t.assigneeId} onChange={(e) => setTodo(i, { assigneeId: e.target.value })} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}>
                          <option value="">담당 없음</option>
                          {board.members.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </span>
                      <span className={`sel${noDue ? ' empty' : ''}`} style={{ position: 'relative', cursor: 'pointer' }}>
                        {md(t.due)} ▾
                        <input type="date" aria-label="마감" value={t.due} onChange={(e) => setTodo(i, { due: e.target.value })} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
                      </span>
                      {t.at ? (
                        <a className="ts" href="#" onClick={stopLink(soon)}>
                          {t.at}
                        </a>
                      ) : (
                        <span className="ts" />
                      )}
                      <span className="del" role="button" tabIndex={0} aria-label="지우기" style={{ cursor: 'pointer' }} onClick={() => setTodos((l) => l.filter((_, k) => k !== i))}>
                        ✕
                      </span>
                    </div>
                  );
                })}
                <a className="add5" href="#" onClick={stopLink(() => { setTodos((l) => [...l, { text: '', assigneeId: '', due: '', checked: true }]); setEditing(`t${todos.length}`); })}>
                  + 할 일 추가
                </a>
                {missingDue > 0 && <p className="nt">마감이 비어 있는 할 일이 {missingDue}개 있어요.</p>}
                {saveError && <p className="nt">{saveError}</p>}
              </dd>
            </dl>
          </section>
        </div>
      </>
    );
  }

  return (
    <ProjectShell scope="ToneMeetingDraft" board={board} tab="meetings">
      {body}
    </ProjectShell>
  );
}
