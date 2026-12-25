import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { FolderKanban } from 'lucide-react';
import { projectExtraApi } from '@/api/projectExtra';
import { useAuthStore } from '@/store/authStore';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import ProjectShell from '@/components/project/ProjectShell';
import useProjectBoard from '@/components/project/useProjectBoard';
import '@/pages/design/ToneProjectMeeting.css';
import '@/pages/design/ToneMeetingUpload.css';

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const Mic = () => (
  <i className="m">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0014 0M12 18v3" />
    </svg>
  </i>
);
const dotMd = (d) => `${d.slice(5, 7)}.${d.slice(8, 10)}`;
const koDate = (d) => {
  const day = new Date(`${d}T00:00:00Z`);
  return `${day.getUTCFullYear()}년 ${day.getUTCMonth() + 1}월 ${day.getUTCDate()}일(${WD[day.getUTCDay()]})`;
};
const mdSlash = (d) => (d ? `${d.slice(5, 7)}/${d.slice(8, 10)}` : '—');
const audioNotAvailable = () => toast.info?.('목업에는 녹음 파일이 없어요.') ?? toast.success('목업에는 녹음 파일이 없어요.');

/** 파일 올리기 → AI 정리 시작 (시안 ⑦-6e) */
function UploadModal({ projectId, members, me, onClose }) {
  const navigate = useNavigate();
  const input = useRef(null);
  const [file, setFile] = useState(null); // { name, size, minutes }
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toLocaleDateString('sv-SE'));
  const [time, setTime] = useState('14:00');
  const [ids, setIds] = useState([me?.id].filter(Boolean));
  const [consent, setConsent] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = (f) => {
    if (!f) return;
    const mb = f.size / 1048576;
    const fallback = Math.max(1, Math.round(mb / 0.92));
    const done = (minutes) => {
      setFile({ name: f.name, size: mb >= 1 ? `${Math.round(mb)}MB` : `${Math.max(1, Math.round(f.size / 1024))}KB`, minutes });
    };
    setTitle((t) => t || f.name.replace(/\.[^.]+$/, '').replace(/[_-]?\d{4}$/, '').replaceAll('_', ' ').trim());
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) && audio.duration > 0 ? Math.max(1, Math.round(audio.duration / 60)) : fallback);
    audio.onerror = () => done(fallback);
    audio.src = URL.createObjectURL(f);
  };

  const start = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await projectExtraApi.createMeeting(projectId, {
        title,
        date,
        startTime: time,
        attendeeIds: ids,
        source: 'AI',
        fileName: file?.name,
        fileSize: file?.size,
        minutes: file?.minutes,
      });
      toast.success('정리를 시작했어요. 끝나면 알림으로 알려 드려요.');
      navigate(`/projects/${projectId}/meetings/${res.id}/draft`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const others = members.filter((m) => !ids.includes(m.id));
  return (
    <>
      <div className="dim" onClick={onClose} />
      <div className="modal" role="dialog" aria-label="AI로 회의록 정리">
        <div className="mhd">
          <h2>AI로 회의록 정리</h2>
          <span className="x" role="button" tabIndex={0} aria-label="닫기" onClick={onClose} style={{ cursor: 'pointer' }}>
            ✕
          </span>
        </div>
        <div className="mtab">
          <span className="on">파일 올리기</span>
          <span className="off">
            줌 녹화 가져오기<small>관리자 연결 필요</small>
          </span>
        </div>
        <input ref={input} type="file" accept="audio/*,video/*,.m4a,.mp3,.wav" hidden onChange={(e) => pick(e.target.files?.[0])} />
        {file ? (
          <>
            <div className="file">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0014 0M12 18v3" />
              </svg>
              <div>
                <b>{file.name}</b>
                <small>
                  {file.minutes}분 · {file.size} · 올리기 끝
                </small>
              </div>
              <a href="#" onClick={(e) => { e.preventDefault(); input.current?.click(); }}>
                바꾸기
              </a>
            </div>
            <div className="fbar">
              <i />
            </div>
          </>
        ) : (
          <div className="file" onClick={() => input.current?.click()} style={{ cursor: 'pointer' }} role="button" tabIndex={0}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0014 0M12 18v3" />
            </svg>
            <div>
              <b>녹음 파일을 골라 주세요</b>
              <small>m4a · mp3 · wav · 영상 파일도 돼요</small>
            </div>
          </div>
        )}
        <div className="fm">
          <label htmlFor="mt-title">회의 이름</label>
          <input id="mt-title" className="in" value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%', border: 0 }} />
        </div>
        <div className="fm two">
          <div>
            <label htmlFor="mt-date">날짜</label>
            <div className="in" style={{ position: 'relative', cursor: 'pointer' }}>
              {date ? `${date.replaceAll('-', '.')} (${WD[new Date(`${date}T00:00:00Z`).getUTCDay()]})` : '날짜 고르기'}
              <input id="mt-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} aria-label="날짜" style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
            </div>
          </div>
          <div>
            <label htmlFor="mt-time">시작 시각</label>
            <div className="in" style={{ position: 'relative', cursor: 'pointer' }}>
              {time}
              <input id="mt-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} aria-label="시작 시각" style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
            </div>
          </div>
        </div>
        <div className="fm">
          <label>참석자</label>
          <div className="in chips" style={{ flexWrap: 'wrap', height: 'auto', minHeight: 38, padding: '6px 12px' }}>
            {ids.map((uid) => (
              <span key={uid} onClick={() => setIds((l) => l.filter((x) => x !== uid))} title="누르면 빼요" style={{ cursor: 'pointer' }}>
                {members.find((m) => m.id === uid)?.name || me?.name}
              </span>
            ))}
            {others.length > 0 && (
              <em style={{ position: 'relative', cursor: 'pointer' }}>
                + 추가
                <select
                  aria-label="참석자 추가"
                  value=""
                  onChange={(e) => e.target.value && setIds((l) => [...l, Number(e.target.value)])}
                  style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                >
                  <option value="" />
                  {others.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </em>
            )}
          </div>
        </div>
        <label className="cons" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} hidden />
          <span className="cb" style={consent ? undefined : { background: '#fff', boxShadow: 'inset 0 0 0 1.5px #c9d0d8' }}>
            {consent && (
              <svg viewBox="0 0 24 24">
                <path d="M5 12l5 5 9-10" />
              </svg>
            )}
          </span>
          참석자에게 녹음한다고 알렸어요
        </label>
        {error && <p style={{ color: '#e03a3e', fontSize: 12.5, margin: '10px 0 0' }}>{error}</p>}
        <div className="mft">
          <span>{file ? `${file.minutes}분 녹음은 ${Math.max(1, Math.round(file.minutes / 5))}분쯤 걸려요. 끝나면 알림으로 알려 드려요.` : '녹음 파일을 올리면 AI가 회의록 초안을 만들어요.'}</span>
          <a className="cn" href="#" onClick={(e) => { e.preventDefault(); onClose(); }}>
            취소
          </a>
          <a
            className="go2"
            href="#"
            style={!file || !title.trim() || !consent || busy ? { opacity: 0.45, pointerEvents: 'none' } : undefined}
            onClick={(e) => {
              e.preventDefault();
              start();
            }}
          >
            정리 시작
          </a>
        </div>
      </div>
    </>
  );
}

export default function ProjectMeetingsPage({ upload = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const me = useAuthStore((s) => s.user);
  const { board, error } = useProjectBoard(id);
  const [list, setList] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [detail, setDetail] = useState(null);
  const [q, setQ] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    projectExtraApi
      .meetings(id)
      .then((r) => alive && setList(r))
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [id, reload]);

  const wanted = Number(params.get('m')) || null;
  const selectedId = wanted || list?.find((m) => m.state === 'DONE')?.id || null;
  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return undefined;
    }
    let alive = true;
    projectExtraApi
      .meeting(id, selectedId)
      .then((d) => alive && setDetail(d))
      .catch(() => alive && setDetail(null));
    return () => {
      alive = false;
    };
  }, [id, selectedId, reload]);

  if (error && !board) return <EmptyState icon={FolderKanban} title="회의록을 열 수 없습니다" description={error} />;
  if (!board) return <PageLoader />;

  const makeTask = async (todo) => {
    try {
      const res = await projectExtraApi.todoToTask(id, detail.id, todo.id);
      toast.success(`${res.taskKey}로 만들었어요.`);
      setReload((n) => n + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const scope = upload ? 'ToneMeetingUpload' : 'ToneProjectMeeting';
  const s = q.trim().toLowerCase();
  const rows = (list || []).filter(
    (m) => !s || m.title.toLowerCase().includes(s) || (detail && m.id === detail.id && JSON.stringify(detail).toLowerCase().includes(s)),
  );

  let body;
  if (missing) body = <ComingSoon name="회의록" />;
  else if (failed) body = <p style={{ color: '#8b95a1' }}>{failed}</p>;
  else if (!list) body = <PageLoader />;
  else {
    body = (
      <div className="mm">
        <nav className="ml">
          {rows.map((m) => {
            const pend = m.state === 'DRAFT';
            const d = new Date(`${m.date}T00:00:00Z`);
            const content = (
              <>
                <span className="dt">
                  {dotMd(m.date)}
                  <small>{WD[d.getUTCDay()]}</small>
                </span>
                <span className="mt">
                  {m.title}
                  <small>
                    {pend ? (
                      `AI가 정리 중이에요${m.audioMinutes ? ` · 녹음 ${m.audioMinutes}분` : ''}`
                    ) : (
                      <>
                        {m.hasAudio && <Mic />}
                        {m.attendeeCount}명 · 할 일 {m.todoCount}
                      </>
                    )}
                  </small>
                </span>
              </>
            );
            return pend ? (
              <Link key={m.id} className="mi pend" to={`/projects/${id}/meetings/${m.id}/draft`}>
                {content}
              </Link>
            ) : (
              <a
                key={m.id}
                className={`mi${detail?.id === m.id ? ' on' : ''}`}
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setParams({ m: String(m.id) }, { replace: true });
                }}
              >
                {content}
              </a>
            );
          })}
          {!rows.length && <p style={{ padding: '18px 12px', color: '#8b95a1', fontSize: 13 }}>{list.length ? '찾는 회의록이 없어요.' : '아직 회의록이 없어요. 녹음을 올리거나 직접 써 보세요.'}</p>}
        </nav>
        {detail && detail.state === 'DONE' ? (
          <article className="md">
            <div className="mh">
              <h2>{detail.title}</h2>
              <Link className="ed" to={`/projects/${id}/meetings/${detail.id}/draft`}>
                수정
              </Link>
            </div>
            {detail.source === 'AI' && (
              <div className="ai">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
                </svg>
                <span>
                  AI가 녹음 {detail.audioMinutes}분을 정리했고, {detail.confirmedBy}가 확인했어요
                </span>
                <a href="#" onClick={(e) => { e.preventDefault(); audioNotAvailable(); }}>
                  녹음 듣기
                </a>
                <a href="#" onClick={(e) => { e.preventDefault(); audioNotAvailable(); }}>
                  받아쓴 글
                </a>
              </div>
            )}
            <dl className="kv4">
              <dt>일시</dt>
              <dd>
                {koDate(detail.date)} {detail.startTime}
                {detail.endTime ? ` – ${detail.endTime}` : ''}
              </dd>
              {detail.place && (
                <>
                  <dt>장소</dt>
                  <dd>{detail.place}</dd>
                </>
              )}
              <dt>참석</dt>
              <dd>
                {detail.attendees.map((a, i) => (
                  <span key={a.id}>
                    {i > 0 && ' · '}
                    {a.absent ? <s style={{ marginLeft: 0 }}>{a.name}</s> : a.name}
                  </span>
                ))}
              </dd>
              {detail.summary && (
                <>
                  <dt>요약</dt>
                  <dd>{detail.summary}</dd>
                </>
              )}
              <dt>정한 것</dt>
              <dd>
                {detail.decisions.length ? (
                  <ol className="dc">
                    {detail.decisions.map((d, i) => (
                      <li key={i}>{d.text}</li>
                    ))}
                  </ol>
                ) : (
                  '—'
                )}
              </dd>
              <dt>할 일</dt>
              <dd>
                {detail.todos.length ? (
                  <>
                    <div className="tr4 th4">
                      <span>내용</span>
                      <span>담당</span>
                      <span>마감</span>
                      <span />
                    </div>
                    {detail.todos.map((t) => (
                      <div className="tr4" key={t.id}>
                        <span>{t.text}</span>
                        <span className="w4">{t.assignee?.name || '—'}</span>
                        <span className="w4">{mdSlash(t.due)}</span>
                        {t.taskKey ? (
                          <Link className="lk3" to={`/projects/${id}/board`}>
                            {t.taskKey}
                          </Link>
                        ) : (
                          <a className="mk" href="#" onClick={(e) => { e.preventDefault(); makeTask(t); }}>
                            업무로 만들기
                          </a>
                        )}
                      </div>
                    ))}
                  </>
                ) : (
                  '—'
                )}
              </dd>
              {detail.attachments.length > 0 && (
                <>
                  <dt>첨부</dt>
                  <dd>
                    {detail.attachments.map((f) => (
                      <div className="fz" key={f.name}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7" />
                        </svg>
                        {f.name}
                        <span>{f.size}</span>
                      </div>
                    ))}
                  </dd>
                </>
              )}
            </dl>
          </article>
        ) : (
          <article className="md" />
        )}
      </div>
    );
  }

  const write = async () => {
    const today = new Date().toLocaleDateString('sv-SE');
    try {
      const res = await projectExtraApi.createMeeting(id, { title: '새 회의', date: today, startTime: '10:00', attendeeIds: [me.id], source: 'MANUAL' });
      navigate(`/projects/${id}/meetings/${res.id}/draft`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <ProjectShell scope={scope} board={board} tab="meetings" extra={reload}>
      <div className="fl">
        <label className="sch" style={{ marginLeft: 0, width: 300 }}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="회의 제목, 내용으로 찾기" aria-label="회의록 검색" />
        </label>
        <Link className="rec" to={`/projects/${id}/meetings/upload`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
          </svg>
          AI 정리
        </Link>
        <a className="wr2" style={{ marginLeft: 0 }} href="#" onClick={(e) => { e.preventDefault(); write(); }}>
          직접 쓰기
        </a>
      </div>
      {body}
      {upload && (
        <UploadModal
          projectId={id}
          members={board.members}
          me={me}
          onClose={() => navigate(`/projects/${id}/meetings`)}
        />
      )}
    </ProjectShell>
  );
}
